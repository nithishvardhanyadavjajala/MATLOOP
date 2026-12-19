package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.entity.StoredFileEntity;
import com.loopora.loopora_backend.exception.BadRequestException;
import com.loopora.loopora_backend.exception.ResourceNotFoundException;
import com.loopora.loopora_backend.repository.StoredFileRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"
    );

    private static final Set<String> ALLOWED_PROOF_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"
    );

    private final StoredFileRepository storedFileRepository;
    private final Path legacyUploadRoot;

    public FileStorageService(
            StoredFileRepository storedFileRepository,
            @Value("${app.upload.dir:uploads}") String uploadDir) {
        this.storedFileRepository = storedFileRepository;
        this.legacyUploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @Transactional
    public StoredFile storeProof(MultipartFile file) {
        return store(file, ALLOWED_PROOF_TYPES, "Only image or PDF handover proofs are allowed", true, null, null);
    }

    @Transactional
    public StoredFile storeProof(MultipartFile file, Long ownerUserId, Long exchangeId) {
        return store(file, ALLOWED_PROOF_TYPES, "Only image or PDF handover proofs are allowed", true, ownerUserId, exchangeId);
    }

    @Transactional
    public StoredFile storeImage(MultipartFile file) {
        return store(file, ALLOWED_IMAGE_TYPES, "Only JPEG, PNG, WEBP, or GIF images are allowed", false, null, null);
    }

    @Transactional
    public void storeBytesIfAbsent(String fileKey, String originalName, String contentType, byte[] bytes) {
        if (storedFileRepository.existsByFileKey(fileKey)) {
            return;
        }
        StoredFileEntity entity = new StoredFileEntity();
        entity.setFileKey(fileKey);
        entity.setFileName(originalName);
        entity.setContentType(contentType);
        entity.setFileSize(bytes.length);
        entity.setFileData(bytes);
        storedFileRepository.save(entity);
    }

    private StoredFile store(MultipartFile file, Set<String> allowedTypes, String typeErrorMsg,
                             boolean privateAccess, Long ownerUserId, Long relatedExchangeId) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Uploaded file must not be empty");
        }
        String contentType = file.getContentType();
        if (contentType == null || !allowedTypes.contains(contentType.toLowerCase())) {
            throw new BadRequestException(typeErrorMsg);
        }

        String originalName = StringUtils.cleanPath(file.getOriginalFilename() != null ? file.getOriginalFilename() : "upload");
        String ext = "";
        int dot = originalName.lastIndexOf('.');
        if (dot >= 0 && dot < originalName.length() - 1) {
            ext = originalName.substring(dot).replaceAll("[^a-zA-Z0-9.]", "");
        }
        String fileKey = UUID.randomUUID() + ext;

        try {
            byte[] bytes = file.getBytes();
            StoredFileEntity entity = new StoredFileEntity();
            entity.setFileKey(fileKey);
            entity.setFileName(originalName);
            entity.setContentType(contentType.toLowerCase());
            entity.setFileSize(bytes.length);
            entity.setPrivateAccess(privateAccess);
            entity.setOwnerUserId(ownerUserId);
            entity.setRelatedExchangeId(relatedExchangeId);
            entity.setFileData(bytes);
            storedFileRepository.save(entity);
            return new StoredFile(fileKey, originalName, contentType.toLowerCase(), bytes.length, "/api/uploads/" + fileKey);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to read uploaded file bytes", ex);
        }
    }

    @Transactional(readOnly = true)
    public LoadedFile loadFile(String fileKey) {
        return storedFileRepository.findByFileKey(fileKey)
                .map(entity -> new LoadedFile(
                        entity.getFileData(), entity.getContentType(), entity.getFileName(),
                        entity.isPrivateAccess(), entity.getOwnerUserId(), entity.getRelatedExchangeId()))
                .orElseGet(() -> loadLegacyDiskFallback(fileKey));
    }

    private LoadedFile loadLegacyDiskFallback(String fileKey) {
        Path file = legacyUploadRoot.resolve(fileKey).normalize();
        if (!file.startsWith(legacyUploadRoot) || !Files.exists(file) || !Files.isReadable(file)) {
            throw new ResourceNotFoundException("File not found: " + fileKey);
        }
        try {
            byte[] bytes = Files.readAllBytes(file);
            String probed = Files.probeContentType(file);
            if (probed == null) {
                probed = inferContentType(fileKey);
            }
            return new LoadedFile(bytes, probed, fileKey, false, null, null);
        } catch (IOException ex) {
            throw new ResourceNotFoundException("File not found: " + fileKey);
        }
    }

    private String inferContentType(String filename) {
        String lower = filename.toLowerCase();
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".gif")) return "image/gif";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".pdf")) return "application/pdf";
        return "application/octet-stream";
    }

    public record StoredFile(String storedFilename, String originalName, String contentType, long size, String url) {}
    public record LoadedFile(byte[] data, String contentType, String fileName, boolean privateAccess, Long ownerUserId, Long relatedExchangeId) {}
}
