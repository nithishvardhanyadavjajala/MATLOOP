package com.loopora.loopora_backend.entity.enums;

public enum NotificationType {
    ACCOUNT,
    EMAIL_VERIFICATION,
    LISTING,
    REQUEST,
    NEGOTIATION,
    EXCHANGE,
    DELIVERY,
    OTP,
    PAYMENT,
    DISPUTE,
    VERIFICATION,
    SYSTEM,
    // Legacy values retained for backward compatibility with existing DB rows
    REQUEST_RECEIVED,
    REQUEST_UPDATED,
    EXCHANGE_RESERVED,
    COLLECTION_SCHEDULED,
    HANDOVER_CONFIRMED,
    DISPUTE_OPENED,
    FLAG_CREATED,
    FLAG_RESOLVED,
    EXCHANGE_VERIFIED
}
