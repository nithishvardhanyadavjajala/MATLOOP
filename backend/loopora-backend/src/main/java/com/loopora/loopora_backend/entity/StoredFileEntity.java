package com.loopora.loopora_backend.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "stored_files", uniqueConstraints = {
        @UniqueConstraint(name = "uk_stored_files_key", columnNames = "file_key")
})
public class StoredFileEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "file_key", nullable = false, length = 180)
    private String fileKey;

    @Column(name = "file_name", length = 255)
    private String fileName;

    @Column(name = "content_type", nullable = false, length = 100)
    private String contentType;

    @Column(name = "file_size", nullable = false)
    private long fileSize;

    @Column(name = "private_access")
    private Boolean privateAccess = Boolean.FALSE;

    @Column(name = "owner_user_id")
    private Long ownerUserId;

    @Column(name = "related_exchange_id")
    private Long relatedExchangeId;

    @Lob
    @Basic(fetch = FetchType.LAZY)
    @Column(name = "file_data", nullable = false, columnDefinition = "LONGBLOB")
    private byte[] fileData;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getFileKey() { return fileKey; }
    public void setFileKey(String fileKey) { this.fileKey = fileKey; }

    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }

    public String getContentType() { return contentType; }
    public void setContentType(String contentType) { this.contentType = contentType; }

    public long getFileSize() { return fileSize; }
    public void setFileSize(long fileSize) { this.fileSize = fileSize; }

    public boolean isPrivateAccess() { return Boolean.TRUE.equals(privateAccess); }
    public void setPrivateAccess(Boolean privateAccess) { this.privateAccess = privateAccess; }

    public Long getOwnerUserId() { return ownerUserId; }
    public void setOwnerUserId(Long ownerUserId) { this.ownerUserId = ownerUserId; }

    public Long getRelatedExchangeId() { return relatedExchangeId; }
    public void setRelatedExchangeId(Long relatedExchangeId) { this.relatedExchangeId = relatedExchangeId; }

    public byte[] getFileData() { return fileData; }
    public void setFileData(byte[] fileData) { this.fileData = fileData; }

    public Instant getCreatedAt() { return createdAt; }
}
