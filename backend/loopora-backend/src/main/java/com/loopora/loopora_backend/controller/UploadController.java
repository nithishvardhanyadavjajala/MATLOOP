package com.loopora.loopora_backend.controller;

import com.loopora.loopora_backend.entity.enums.UserRole;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.repository.ExchangeRepository;
import com.loopora.loopora_backend.security.UserPrincipal;
import com.loopora.loopora_backend.service.FileStorageService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/uploads")
public class UploadController {

    private final FileStorageService fileStorageService;
    private final ExchangeRepository exchangeRepository;

    public UploadController(FileStorageService fileStorageService, ExchangeRepository exchangeRepository) {
        this.fileStorageService = fileStorageService;
        this.exchangeRepository = exchangeRepository;
    }

    @GetMapping("/{filename:.+}")
    public ResponseEntity<byte[]> serveFile(@PathVariable String filename) {
        FileStorageService.LoadedFile loaded = fileStorageService.loadFile(filename);

        if (loaded.privateAccess()) {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
                throw new ForbiddenOperationException("Authentication required to view private verification documents");
            }
            boolean isVerifier = principal.getRole() == UserRole.NETWORK_VERIFIER;
            boolean isOwner = loaded.ownerUserId() != null && loaded.ownerUserId().equals(principal.getId());
            boolean isParticipant = loaded.relatedExchangeId() != null && exchangeRepository.findById(loaded.relatedExchangeId())
                    .map(ex -> ex.getSupplier().getId().equals(principal.getId()) || ex.getBuyer().getId().equals(principal.getId()))
                    .orElse(false);
            if (!isVerifier && !isOwner && !isParticipant) {
                throw new ForbiddenOperationException("You are not authorized to access this verification document");
            }
        }

        String contentType = loaded.contentType() != null
                ? loaded.contentType()
                : MediaType.APPLICATION_OCTET_STREAM_VALUE;

        String cacheHeader = loaded.privateAccess() ? "private, no-store" : "max-age=86400";
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CACHE_CONTROL, cacheHeader)
                .body(loaded.data());
    }
}
