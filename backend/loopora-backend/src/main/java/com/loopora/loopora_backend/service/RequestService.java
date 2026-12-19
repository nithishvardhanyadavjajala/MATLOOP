package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.dto.request.CreateExchangeRequestDto;
import com.loopora.loopora_backend.dto.request.RequestActionDto;
import com.loopora.loopora_backend.dto.response.ExchangeRequestResponse;
import com.loopora.loopora_backend.dto.response.NegotiationResponse;
import com.loopora.loopora_backend.entity.*;
import com.loopora.loopora_backend.entity.enums.*;
import com.loopora.loopora_backend.event.EmailDispatchRequestedEvent;
import com.loopora.loopora_backend.exception.BusinessValidationException;
import com.loopora.loopora_backend.exception.ConflictException;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.exception.ResourceNotFoundException;
import com.loopora.loopora_backend.repository.*;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class RequestService {

    private final MaterialRequestRepository requestRepository;
    private final MaterialRepository materialRepository;
    private final UserRepository userRepository;
    private final BusinessProfileRepository businessProfileRepository;
    private final ExchangeRepository exchangeRepository;
    private final NotificationService notificationService;
    private final ApplicationEventPublisher eventPublisher;
    private final OrganizationAccessHelper orgHelper;
    private final AuditLogService auditLogService;

    public RequestService(
            MaterialRequestRepository requestRepository,
            MaterialRepository materialRepository,
            UserRepository userRepository,
            BusinessProfileRepository businessProfileRepository,
            ExchangeRepository exchangeRepository,
            NotificationService notificationService,
            ApplicationEventPublisher eventPublisher,
            OrganizationAccessHelper orgHelper,
            AuditLogService auditLogService) {
        this.requestRepository = requestRepository;
        this.materialRepository = materialRepository;
        this.userRepository = userRepository;
        this.businessProfileRepository = businessProfileRepository;
        this.exchangeRepository = exchangeRepository;
        this.notificationService = notificationService;
        this.eventPublisher = eventPublisher;
        this.orgHelper = orgHelper;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public ExchangeRequestResponse createRequest(Long buyerId, Long listingId, CreateExchangeRequestDto dto) {
        User buyer = userRepository.findById(buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("Buyer not found"));
        if (buyer.getRole() == UserRole.NETWORK_VERIFIER || !buyer.isCanBuy()) {
            throw new ForbiddenOperationException("Only business organizations can submit material requests");
        }

        Material listing = materialRepository.findById(listingId)
                .orElseThrow(() -> new ResourceNotFoundException("Material listing not found"));
        orgHelper.assertVerifiedAndDistinctOrganization(
                buyer,
                listing.getSupplier(),
                "Organizations cannot request or purchase materials listed by their own organization"
        );
        if (listing.getStatus() != MaterialStatus.ACTIVE && listing.getStatus() != MaterialStatus.PARTIALLY_RESERVED) {
            throw new ConflictException("This material listing is not currently open for requests (status: " + listing.getStatus() + ")");
        }
        if (dto.preferredPickupDate() == null) {
            throw new BusinessValidationException("Preferred pickup date is required");
        }
        LocalDate todayUtc = LocalDate.now(ZoneOffset.UTC);
        if (dto.preferredPickupDate().isBefore(todayUtc)) {
            throw new BusinessValidationException("Preferred pickup date cannot be in the past");
        }
        if (requestRepository.existsByBuyerIdAndListingIdAndStatusIn(
                buyerId, listingId, List.of(RequestStatus.PENDING, RequestStatus.COUNTERED_BY_SUPPLIER, RequestStatus.COUNTERED_BY_BUYER))) {
            throw new ConflictException("You already have an active order/request for this product. Please cancel your existing request before placing a new one with a different quantity.");
        }
        if (listing.getAvailabilityStart() != null && todayUtc.isBefore(listing.getAvailabilityStart())) {
            throw new ConflictException("Listing availability window has not opened yet (starts " + listing.getAvailabilityStart() + ")");
        }
        if (listing.getAvailabilityEnd() != null && todayUtc.isAfter(listing.getAvailabilityEnd())) {
            throw new ConflictException("Listing availability window expired on " + listing.getAvailabilityEnd());
        }
        if (dto.requestedQty().compareTo(listing.getAvailableQuantity()) > 0) {
            throw new BusinessValidationException(
                    "Requested quantity (" + dto.requestedQty() + ") exceeds available quantity (" + listing.getAvailableQuantity() + ")");
        }

        BigDecimal effectivePrice = switch (listing.getPricingMode() != null ? listing.getPricingMode() : PricingMode.FREE) {
            case FIXED -> listing.getUnitPrice() != null ? listing.getUnitPrice() : BigDecimal.ZERO;
            case FREE -> BigDecimal.ZERO;
            case NEGOTIABLE -> dto.quotedPrice() != null ? dto.quotedPrice() : listing.getUnitPrice();
        };

        MaterialRequest req = new MaterialRequest();
        req.setListing(listing);
        req.setBuyer(buyer);
        req.setRequestedQty(dto.requestedQty());
        req.setQuotedPrice(effectivePrice);
        req.setProposedTerms(dto.proposedTerms());
        req.setPreferredPickupDate(dto.preferredPickupDate());
        req.setFulfillmentMode(dto.fulfillmentMode() != null ? dto.fulfillmentMode() : FulfillmentMode.COURIER_SHIPPING);
        req.setStatus(RequestStatus.PENDING);

        RequestNegotiation initial = new RequestNegotiation();
        initial.setRequest(req);
        initial.setSender(buyer);
        initial.setSenderRole(UserRole.BUYER);
        initial.setActionType(NegotiationAction.INITIAL_REQUEST);
        initial.setProposedQty(dto.requestedQty());
        initial.setProposedPrice(effectivePrice);
        initial.setProposedTerms(dto.proposedTerms());
        initial.setMessage(dto.message() != null && !dto.message().isBlank() ? dto.message() : "Initial quantity request submitted");
        req.getNegotiations().add(initial);

        req = requestRepository.save(req);

        String qtyDisplay = dto.requestedQty() + " " + listing.getUnit();
        notificationService.notifyUser(
                listing.getSupplier(),
                "New material request received",
                buyer.getName() + " requested " + qtyDisplay + " of " + listing.getTitle(),
                NotificationType.REQUEST,
                "REQUEST",
                req.getId(),
                "/requests",
                "REQ_NEW_SUP_" + req.getId()
        );
        notificationService.notifyUser(
                buyer,
                "Material request submitted",
                "Your request for " + qtyDisplay + " of \"" + listing.getTitle() + "\" was sent to " + orgHelper.getDisplayOrganizationName(listing.getSupplier()) + ".",
                NotificationType.REQUEST,
                "REQUEST",
                req.getId(),
                "/requests",
                "REQ_NEW_BUY_" + req.getId()
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "BUYER_REQUEST",
                listing.getSupplier().getEmail(),
                listing.getSupplier().getName(),
                listing.getSupplier().getPreferredLanguage(),
                "REQ_NEW_" + req.getId(),
                "New Buyer Request: " + listing.getTitle(),
                "Hello " + listing.getSupplier().getName() + ",\n\n"
                        + buyer.getName() + " requested " + qtyDisplay
                        + " of \"" + listing.getTitle() + "\".\nReview and accept, reject, or counter in Requests.",
                Map.of(
                        "requestId", String.valueOf(req.getId()),
                        "materialTitle", listing.getTitle(),
                        "quantity", qtyDisplay,
                        "buyerOrg", orgHelper.getDisplayOrganizationName(buyer),
                        "supplierOrg", orgHelper.getDisplayOrganizationName(listing.getSupplier()),
                        "status", "PENDING"
                )
        ));
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "BUYER_REQUEST",
                buyer.getEmail(),
                buyer.getName(),
                buyer.getPreferredLanguage(),
                "REQ_NEW_ACK_" + req.getId(),
                "Request Confirmation: " + listing.getTitle(),
                "Hello " + buyer.getName() + ",\n\nYour request for " + qtyDisplay
                        + " of \"" + listing.getTitle() + "\" has been submitted.",
                Map.of(
                        "requestId", String.valueOf(req.getId()),
                        "materialTitle", listing.getTitle(),
                        "quantity", qtyDisplay,
                        "buyerOrg", orgHelper.getDisplayOrganizationName(buyer),
                        "supplierOrg", orgHelper.getDisplayOrganizationName(listing.getSupplier()),
                        "status", "PENDING"
                )
        ));
        auditLogService.record(buyer, "REQUEST_CREATED", "MATERIAL_REQUEST", req.getId(),
                "REQ-" + req.getId(), "NONE", "PENDING", dto.message());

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
        LocalDate todayUtc = LocalDate.now(ZoneOffset.UTC);
        if (listing.getAvailabilityEnd() != null && todayUtc.isAfter(listing.getAvailabilityEnd())) {
            throw new ConflictException("Listing availability window expired on " + listing.getAvailabilityEnd());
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

        boolean fromCounter = req.getStatus() == RequestStatus.COUNTERED_BY_SUPPLIER
                || req.getStatus() == RequestStatus.COUNTERED_BY_BUYER;
        req.setAgreedQty(agreedQty);
        req.setStatus(RequestStatus.ACCEPTED);

        RequestNegotiation logEntry = new RequestNegotiation();
        logEntry.setRequest(req);
        logEntry.setSender(actor);
        logEntry.setSenderRole(isSupplier ? UserRole.SUPPLIER : UserRole.BUYER);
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
        exchange.setFulfillmentMode(req.getFulfillmentMode() != null ? req.getFulfillmentMode() : FulfillmentMode.LOCAL_COLLECTION);
        exchange.setStatus(ExchangeStatus.RESERVED);
        exchange = exchangeRepository.save(exchange);

        String evType = fromCounter ? "COUNTER_ACCEPTED" : "EXCHANGE_ACCEPTED";
        String qtyDisplay = agreedQty + " " + listing.getUnit();
        Map<String, String> vars = Map.of(
                "exchangeId", String.valueOf(exchange.getId()),
                "requestId", String.valueOf(req.getId()),
                "materialTitle", listing.getTitle(),
                "quantity", qtyDisplay,
                "supplierOrg", orgHelper.getDisplayOrganizationName(listing.getSupplier()),
                "buyerOrg", orgHelper.getDisplayOrganizationName(req.getBuyer()),
                "status", "RESERVED"
        );
        for (User recipient : List.of(req.getBuyer(), listing.getSupplier())) {
            notificationService.notifyUser(
                    recipient,
                    fromCounter ? "Counter-offer accepted & reserved" : "Exchange quantity reserved",
                    qtyDisplay + " of \"" + listing.getTitle() + "\" is now reserved (Exchange #" + exchange.getId() + ").",
                    NotificationType.EXCHANGE,
                    "EXCHANGE",
                    exchange.getId(),
                    "/exchanges?exchangeId=" + exchange.getId(),
                    "EXCH_RES_" + exchange.getId() + "_" + recipient.getId()
            );
            eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                    evType,
                    recipient.getEmail(),
                    recipient.getName(),
                    recipient.getPreferredLanguage(),
                    "EXCH_RES_MAIL_" + exchange.getId() + "_" + recipient.getId(),
                    (fromCounter ? "Counter-Offer Accepted & Reserved" : "Exchange Reserved") + ": Exchange #" + exchange.getId(),
                    "Hello " + recipient.getName() + ",\n\n"
                            + qtyDisplay + " of \"" + listing.getTitle() + "\" is now reserved (Exchange #" + exchange.getId() + "). Schedule collection to proceed.",
                    vars
            ));
        }
        auditLogService.record(actor, "REQUEST_ACCEPTED", "EXCHANGE", exchange.getId(),
                "EX-" + exchange.getId(), "PENDING", "RESERVED", logEntry.getMessage());
    }

    private void processCounter(User actor, MaterialRequest req, boolean isSupplier, boolean isBuyer, RequestActionDto dto) {
        if ((req.getStatus() == RequestStatus.PENDING || req.getStatus() == RequestStatus.COUNTERED_BY_BUYER) && !isSupplier) {
            throw new ForbiddenOperationException("Waiting for supplier response before buyer can counter again");
        }
        if (req.getStatus() == RequestStatus.COUNTERED_BY_SUPPLIER && !isBuyer) {
            throw new ForbiddenOperationException("Waiting for buyer response to your counter-offer");
        }

        if (req.getListing().getPricingMode() != PricingMode.NEGOTIABLE) {
            throw new ConflictException("Counter-offer negotiation is only available for Negotiable Price listings");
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
        counter.setSenderRole(isSupplier ? UserRole.SUPPLIER : UserRole.BUYER);
        counter.setActionType(NegotiationAction.COUNTER_OFFER);
        counter.setProposedQty(nextQty);
        counter.setProposedPrice(req.getQuotedPrice());
        counter.setProposedTerms(req.getProposedTerms());
        counter.setMessage(dto.message() != null && !dto.message().isBlank() ? dto.message() : "Counter-offer proposed");
        req.getNegotiations().add(counter);

        User otherParty = isSupplier ? req.getBuyer() : req.getListing().getSupplier();
        String counterQty = nextQty + " " + req.getListing().getUnit();
        notificationService.notifyUser(
                otherParty,
                "Counter-offer received",
                actor.getName() + " proposed " + counterQty + " for " + req.getListing().getTitle(),
                NotificationType.REQUEST_UPDATED,
                "REQUEST",
                req.getId()
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "COUNTER_OFFER",
                otherParty.getEmail(),
                otherParty.getName(),
                otherParty.getPreferredLanguage(),
                "COUNTER_" + req.getId() + "_" + req.getNegotiations().size(),
                "Counter-Offer Received: " + req.getListing().getTitle(),
                actor.getName() + " proposed " + counterQty
                        + " of \"" + req.getListing().getTitle() + "\". Open Requests & Negotiation to respond.",
                java.util.Map.of(
                        "requestId", String.valueOf(req.getId()),
                        "materialTitle", req.getListing().getTitle(),
                        "quantity", counterQty,
                        "buyerOrg", orgHelper.getDisplayOrganizationName(req.getBuyer()),
                        "supplierOrg", orgHelper.getDisplayOrganizationName(req.getListing().getSupplier()),
                        "status", req.getStatus().name(),
                        "nextAction", "Review counter-offer terms in Requests & Negotiation"
                )
        ));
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
        entry.setSenderRole(isSupplier ? UserRole.SUPPLIER : UserRole.BUYER);
        entry.setActionType(NegotiationAction.REJECT);
        entry.setProposedQty(req.getRequestedQty());
        entry.setMessage(message != null && !message.isBlank() ? message : "Request declined");
        req.getNegotiations().add(entry);

        User otherParty = isSupplier ? req.getBuyer() : req.getListing().getSupplier();
        notificationService.notifyUser(
                otherParty,
                "Exchange request declined",
                actor.getName() + " declined the request for " + req.getListing().getTitle(),
                NotificationType.REQUEST,
                "REQUEST",
                req.getId(),
                "/requests",
                "REQ_DECLINED_" + req.getId()
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                isSupplier ? "SUPPLIER_REJECTED" : "BUYER_REJECTED",
                otherParty.getEmail(),
                otherParty.getName(),
                otherParty.getPreferredLanguage(),
                "DECLINED_" + req.getId(),
                "Request Declined: " + req.getListing().getTitle(),
                actor.getName() + " declined the request for \"" + req.getListing().getTitle() + "\".",
                Map.of(
                        "requestId", String.valueOf(req.getId()),
                        "materialTitle", req.getListing().getTitle(),
                        "quantity", req.getRequestedQty() + " " + req.getListing().getUnit(),
                        "buyerOrg", orgHelper.getDisplayOrganizationName(req.getBuyer()),
                        "supplierOrg", orgHelper.getDisplayOrganizationName(req.getListing().getSupplier()),
                        "status", "REJECTED",
                        "nextAction", "Browse Marketplace for alternative reusable materials"
                )
        ));
    }

    private void processCancel(User actor, MaterialRequest req, boolean isBuyer, String message) {
        if (!isBuyer) {
            throw new ForbiddenOperationException("Only the requesting buyer can cancel this request");
        }
        req.setStatus(RequestStatus.CANCELLED);

        RequestNegotiation entry = new RequestNegotiation();
        entry.setRequest(req);
        entry.setSender(actor);
        entry.setSenderRole(UserRole.BUYER);
        entry.setActionType(NegotiationAction.CANCEL);
        entry.setProposedQty(req.getRequestedQty());
        entry.setMessage(message != null && !message.isBlank() ? message : "Request cancelled by buyer");
        req.getNegotiations().add(entry);

        User supplier = req.getListing().getSupplier();
        notificationService.notifyUser(
                supplier,
                "Buyer request cancelled",
                actor.getName() + " cancelled their request for \"" + req.getListing().getTitle() + "\".",
                NotificationType.REQUEST,
                "REQUEST",
                req.getId(),
                "/requests",
                "REQ_CANCELLED_" + req.getId()
        );
        eventPublisher.publishEvent(new EmailDispatchRequestedEvent(
                "REQUEST_CANCELLED",
                supplier.getEmail(),
                supplier.getName(),
                supplier.getPreferredLanguage(),
                "REQ_CANCEL_EMAIL_" + req.getId(),
                "Request Cancelled: " + req.getListing().getTitle(),
                "Hello " + supplier.getName() + ",\n\n"
                        + actor.getName() + " cancelled request #" + req.getId() + " for \"" + req.getListing().getTitle() + "\".",
                Map.of("requestId", String.valueOf(req.getId()), "materialTitle", req.getListing().getTitle(), "status", "CANCELLED")
        ));
    }

    @Transactional(readOnly = true)
    public List<ExchangeRequestResponse> getRequestsForUser(Long userId, UserRole role) {
        if (role == UserRole.NETWORK_VERIFIER) {
            throw new ForbiddenOperationException("Network verifiers do not access buyer/supplier negotiation requests");
        }
        List<MaterialRequest> requests = switch (role) {
            case BUYER -> requestRepository.findByBuyerIdOrderByCreatedAtDesc(userId);
            case SUPPLIER -> requestRepository.findByListingSupplierIdOrderByCreatedAtDesc(userId);
            case NETWORK_VERIFIER -> List.of();
        };
        return requests.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ExchangeRequestResponse getRequestById(Long userId, UserRole role, Long requestId) {
        if (role == UserRole.NETWORK_VERIFIER) {
            throw new ForbiddenOperationException("Network verifiers do not access buyer/supplier negotiation requests");
        }
        MaterialRequest req = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange request not found"));
        boolean allowed = req.getBuyer().getId().equals(userId)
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
                m.getPricingMode() != null ? m.getPricingMode() : PricingMode.FREE,
                m.getUnitPrice(),
                m.getCurrency() != null ? m.getCurrency() : "INR",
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
                req.getFulfillmentMode(),
                req.getStatus(),
                exchangeId,
                history,
                req.getCreatedAt(),
                req.getUpdatedAt()
        );
    }
}
