package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.dto.request.CreateExchangeRequestDto;
import com.loopora.loopora_backend.dto.request.RequestActionDto;
import com.loopora.loopora_backend.dto.response.ExchangeRequestResponse;
import com.loopora.loopora_backend.dto.response.NegotiationResponse;
import com.loopora.loopora_backend.entity.*;
import com.loopora.loopora_backend.entity.enums.*;
import com.loopora.loopora_backend.exception.BusinessValidationException;
import com.loopora.loopora_backend.exception.ConflictException;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.exception.ResourceNotFoundException;
import com.loopora.loopora_backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;

@Service
public class RequestService {

    private final MaterialRequestRepository requestRepository;
    private final MaterialRepository materialRepository;
    private final UserRepository userRepository;
    private final BusinessProfileRepository businessProfileRepository;
    private final ExchangeRepository exchangeRepository;
    private final NotificationService notificationService;

    public RequestService(
            MaterialRequestRepository requestRepository,
            MaterialRepository materialRepository,
            UserRepository userRepository,
            BusinessProfileRepository businessProfileRepository,
            ExchangeRepository exchangeRepository,
            NotificationService notificationService) {
        this.requestRepository = requestRepository;
        this.materialRepository = materialRepository;
        this.userRepository = userRepository;
        this.businessProfileRepository = businessProfileRepository;
        this.exchangeRepository = exchangeRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public ExchangeRequestResponse createRequest(Long buyerId, Long listingId, CreateExchangeRequestDto dto) {
        User buyer = userRepository.findById(buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("Buyer not found"));
        if (buyer.getRole() != UserRole.BUYER) {
            throw new ForbiddenOperationException("Only buyers can submit material requests");
        }

        Material listing = materialRepository.findById(listingId)
                .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));
        if (listing.getSupplier().getId().equals(buyerId)) {
            throw new BusinessValidationException("You cannot request your own material listing");
        }
        if (listing.getStatus() != MaterialStatus.ACTIVE && listing.getStatus() != MaterialStatus.PARTIALLY_RESERVED) {
            throw new ConflictException("This material listing is not currently open for requests (status: " + listing.getStatus() + ")");
        }
        if (dto.requestedQty().compareTo(listing.getAvailableQuantity()) > 0) {
            throw new BusinessValidationException(
                    "Requested quantity (" + dto.requestedQty() + ") exceeds available quantity (" + listing.getAvailableQuantity() + ")");
        }

        MaterialRequest req = new MaterialRequest();
        req.setListing(listing);
        req.setBuyer(buyer);
        req.setRequestedQty(dto.requestedQty());
        req.setQuotedPrice(dto.quotedPrice());
        req.setProposedTerms(dto.proposedTerms());
        req.setPreferredPickupDate(dto.preferredPickupDate());
        req.setStatus(RequestStatus.PENDING);

        RequestNegotiation initial = new RequestNegotiation();
        initial.setRequest(req);
        initial.setSender(buyer);
        initial.setSenderRole(buyer.getRole());
        initial.setActionType(NegotiationAction.INITIAL_REQUEST);
        initial.setProposedQty(dto.requestedQty());
        initial.setProposedPrice(dto.quotedPrice());
        initial.setProposedTerms(dto.proposedTerms());
        initial.setMessage(dto.message() != null && !dto.message().isBlank() ? dto.message() : "Initial quantity request submitted");
        req.getNegotiations().add(initial);

        req = requestRepository.save(req);

        notificationService.notifyUser(
                listing.getSupplier(),
                "New material request received",
                buyer.getName() + " requested " + dto.requestedQty() + " " + listing.getUnit() + " of " + listing.getTitle(),
                NotificationType.REQUEST_RECEIVED,
                "REQUEST",
                req.getId()
        );

        return toResponse(req);
    }

    @Transactional
    public ExchangeRequestResponse handleAction(Long userId, Long requestId, RequestActionDto dto) {
        User actor = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        MaterialRequest req = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange request not found"));

        boolean isSupplier = req.getListing().getSupplier().getId().equals(userId);
        boolean isBuyer = req.getBuyer().getId().equals(userId);
        if (!isSupplier && !isBuyer) {
            throw new ForbiddenOperationException("You are not authorized to act on this exchange request");
        }

        if (req.getStatus() == RequestStatus.ACCEPTED
                || req.getStatus() == RequestStatus.REJECTED
                || req.getStatus() == RequestStatus.CANCELLED) {
            throw new ConflictException("Request is already finalized with status: " + req.getStatus());
        }

        String action = dto.action().trim().toUpperCase(Locale.ROOT);
        switch (action) {
            case "ACCEPT" -> processAccept(actor, req, isSupplier, isBuyer, dto.message());
            case "COUNTER" -> processCounter(actor, req, isSupplier, isBuyer, dto);
            case "REJECT" -> processReject(actor, req, isSupplier, isBuyer, dto.message());
            case "CANCEL" -> processCancel(actor, req, isBuyer, dto.message());
            default -> throw new BusinessValidationException("Unsupported action: " + dto.action());
        }

        req = requestRepository.save(req);
        return toResponse(req);
    }

    private void processAccept(User actor, MaterialRequest req, boolean isSupplier, boolean isBuyer, String message) {
        if ((req.getStatus() == RequestStatus.PENDING || req.getStatus() == RequestStatus.COUNTERED_BY_BUYER) && !isSupplier) {
            throw new ForbiddenOperationException("Only the supplier can accept this request or buyer counter-offer");
        }
        if (req.getStatus() == RequestStatus.COUNTERED_BY_SUPPLIER && !isBuyer) {
            throw new ForbiddenOperationException("Only the buyer can accept the supplier's counter-offer");
        }

        // Acquire pessimistic write lock on Material to guarantee atomic quantity reservation
        Material listing = materialRepository.findByIdForUpdate(req.getListing().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));

        if (listing.getStatus() == MaterialStatus.FLAGGED
                || listing.getStatus() == MaterialStatus.SUSPENDED
                || listing.getStatus() == MaterialStatus.ARCHIVED) {
            throw new ConflictException("Cannot reserve quantity while listing is " + listing.getStatus());
        }

        BigDecimal agreedQty = req.getRequestedQty();
        if (listing.getAvailableQuantity().compareTo(agreedQty) < 0) {
            throw new ConflictException(
                    "Insufficient available quantity to reserve " + agreedQty + " " + listing.getUnit()
                            + " (remaining: " + listing.getAvailableQuantity() + ")");
        }

        listing.setAvailableQuantity(listing.getAvailableQuantity().subtract(agreedQty));
        listing.setReservedQuantity(listing.getReservedQuantity().add(agreedQty));
        if (listing.getAvailableQuantity().compareTo(BigDecimal.ZERO) == 0) {
            listing.setStatus(MaterialStatus.EXHAUSTED);
        } else {
            listing.setStatus(MaterialStatus.PARTIALLY_RESERVED);
        }
        materialRepository.save(listing);

        req.setAgreedQty(agreedQty);
        req.setStatus(RequestStatus.ACCEPTED);

        RequestNegotiation logEntry = new RequestNegotiation();
        logEntry.setRequest(req);
        logEntry.setSender(actor);
        logEntry.setSenderRole(actor.getRole());
        logEntry.setActionType(NegotiationAction.ACCEPT);
        logEntry.setProposedQty(agreedQty);
        logEntry.setProposedPrice(req.getQuotedPrice());
        logEntry.setProposedTerms(req.getProposedTerms());
        logEntry.setMessage(message != null && !message.isBlank() ? message : "Terms accepted and quantity reserved");
        req.getNegotiations().add(logEntry);

        Exchange exchange = new Exchange();
        exchange.setRequest(req);
        exchange.setListing(listing);
        exchange.setSupplier(listing.getSupplier());
        exchange.setBuyer(req.getBuyer());
        exchange.setAgreedQty(agreedQty);
        exchange.setCollectionLocation(listing.getLocation());
        exchange.setStatus(ExchangeStatus.RESERVED);
        exchange = exchangeRepository.save(exchange);

        User otherParty = isSupplier ? req.getBuyer() : listing.getSupplier();
        notificationService.notifyUser(
                otherParty,
                "Exchange quantity reserved",
                agreedQty + " " + listing.getUnit() + " of " + listing.getTitle() + " is now reserved (Exchange #" + exchange.getId() + ")",
                NotificationType.EXCHANGE_RESERVED,
                "EXCHANGE",
                exchange.getId()
        );
    }

    private void processCounter(User actor, MaterialRequest req, boolean isSupplier, boolean isBuyer, RequestActionDto dto) {
        if ((req.getStatus() == RequestStatus.PENDING || req.getStatus() == RequestStatus.COUNTERED_BY_BUYER) && !isSupplier) {
            throw new ForbiddenOperationException("Waiting for supplier response before buyer can counter again");
        }
        if (req.getStatus() == RequestStatus.COUNTERED_BY_SUPPLIER && !isBuyer) {
            throw new ForbiddenOperationException("Waiting for buyer response to your counter-offer");
        }

        BigDecimal nextQty = dto.proposedQty() != null ? dto.proposedQty() : req.getRequestedQty();
        if (nextQty.compareTo(req.getListing().getAvailableQuantity()) > 0) {
            throw new BusinessValidationException("Proposed quantity exceeds available quantity (" + req.getListing().getAvailableQuantity() + ")");
        }

        req.setRequestedQty(nextQty);
        if (dto.proposedPrice() != null) {
            req.setQuotedPrice(dto.proposedPrice());
        }
        if (dto.proposedTerms() != null && !dto.proposedTerms().isBlank()) {
            req.setProposedTerms(dto.proposedTerms());
        }
        req.setStatus(isSupplier ? RequestStatus.COUNTERED_BY_SUPPLIER : RequestStatus.COUNTERED_BY_BUYER);

        RequestNegotiation counter = new RequestNegotiation();
        counter.setRequest(req);
        counter.setSender(actor);
        counter.setSenderRole(actor.getRole());
        counter.setActionType(NegotiationAction.COUNTER_OFFER);
        counter.setProposedQty(nextQty);
        counter.setProposedPrice(req.getQuotedPrice());
        counter.setProposedTerms(req.getProposedTerms());
        counter.setMessage(dto.message() != null && !dto.message().isBlank() ? dto.message() : "Counter-offer proposed");
        req.getNegotiations().add(counter);

        User otherParty = isSupplier ? req.getBuyer() : req.getListing().getSupplier();
        notificationService.notifyUser(
                otherParty,
                "Counter-offer received",
                actor.getName() + " proposed " + nextQty + " " + req.getListing().getUnit() + " for " + req.getListing().getTitle(),
                NotificationType.REQUEST_UPDATED,
                "REQUEST",
                req.getId()
        );
    }

    private void processReject(User actor, MaterialRequest req, boolean isSupplier, boolean isBuyer, String message) {
        if ((req.getStatus() == RequestStatus.PENDING || req.getStatus() == RequestStatus.COUNTERED_BY_BUYER) && !isSupplier) {
            throw new ForbiddenOperationException("Only the supplier can reject at this stage");
        }
        if (req.getStatus() == RequestStatus.COUNTERED_BY_SUPPLIER && !isBuyer) {
            throw new ForbiddenOperationException("Only the buyer can decline the supplier's counter-offer");
        }
        req.setStatus(RequestStatus.REJECTED);

        RequestNegotiation entry = new RequestNegotiation();
        entry.setRequest(req);
        entry.setSender(actor);
        entry.setSenderRole(actor.getRole());
        entry.setActionType(NegotiationAction.REJECT);
        entry.setProposedQty(req.getRequestedQty());
        entry.setMessage(message != null && !message.isBlank() ? message : "Request declined");
        req.getNegotiations().add(entry);

        User otherParty = isSupplier ? req.getBuyer() : req.getListing().getSupplier();
        notificationService.notifyUser(
                otherParty,
                "Exchange request declined",
                actor.getName() + " declined the request for " + req.getListing().getTitle(),
                NotificationType.REQUEST_UPDATED,
                "REQUEST",
                req.getId()
        );
    }

    private void processCancel(User actor, MaterialRequest req, boolean isBuyer, String message) {
        if (!isBuyer) {
            throw new ForbiddenOperationException("Only the requesting buyer can cancel this request");
        }
        req.setStatus(RequestStatus.CANCELLED);

        RequestNegotiation entry = new RequestNegotiation();
        entry.setRequest(req);
        entry.setSender(actor);
        entry.setSenderRole(actor.getRole());
        entry.setActionType(NegotiationAction.CANCEL);
        entry.setProposedQty(req.getRequestedQty());
        entry.setMessage(message != null && !message.isBlank() ? message : "Request cancelled by buyer");
        req.getNegotiations().add(entry);
    }

    @Transactional(readOnly = true)
    public List<ExchangeRequestResponse> getRequestsForUser(Long userId, UserRole role) {
        List<MaterialRequest> requests = switch (role) {
            case BUYER -> requestRepository.findByBuyerIdOrderByCreatedAtDesc(userId);
            case SUPPLIER -> requestRepository.findByListingSupplierIdOrderByCreatedAtDesc(userId);
            case NETWORK_VERIFIER -> requestRepository.findAllByOrderByCreatedAtDesc();
        };
        return requests.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ExchangeRequestResponse getRequestById(Long userId, UserRole role, Long requestId) {
        MaterialRequest req = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange request not found"));
        boolean allowed = role == UserRole.NETWORK_VERIFIER
                || req.getBuyer().getId().equals(userId)
                || req.getListing().getSupplier().getId().equals(userId);
        if (!allowed) {
            throw new ForbiddenOperationException("You cannot view this exchange request");
        }
        return toResponse(req);
    }

    public ExchangeRequestResponse toResponse(MaterialRequest req) {
        Material m = req.getListing();
        User supplier = m.getSupplier();
        User buyer = req.getBuyer();
        String supplierOrg = businessProfileRepository.findByUserId(supplier.getId())
                .map(BusinessProfile::getOrganizationName).orElse(supplier.getName());
        String buyerOrg = businessProfileRepository.findByUserId(buyer.getId())
                .map(BusinessProfile::getOrganizationName).orElse(buyer.getName());
        Long exchangeId = exchangeRepository.findByRequestId(req.getId()).map(Exchange::getId).orElse(null);

        List<NegotiationResponse> history = req.getNegotiations().stream()
                .map(n -> new NegotiationResponse(
                        n.getId(), n.getSender().getId(), n.getSender().getName(),
                        n.getSenderRole(), n.getActionType(), n.getProposedQty(),
                        n.getProposedPrice(), n.getProposedTerms(), n.getMessage(), n.getCreatedAt()
                ))
                .toList();

        return new ExchangeRequestResponse(
                req.getId(),
                m.getId(),
                m.getTitle(),
                m.getCategory(),
                m.getUnit(),
                m.getAvailableQuantity(),
                supplier.getId(),
                supplier.getName(),
                supplierOrg,
                buyer.getId(),
                buyer.getName(),
                buyerOrg,
                req.getRequestedQty(),
                req.getAgreedQty(),
                req.getQuotedPrice(),
                req.getProposedTerms(),
                req.getPreferredPickupDate(),
                req.getStatus(),
                exchangeId,
                history,
                req.getCreatedAt(),
                req.getUpdatedAt()
        );
    }
}
