package com.loopora.loopora_backend.event;

import java.util.Map;

/**
 * Domain event published inside service transactions so email notifications
 * are queued/dispatched strictly AFTER the database transaction commits.
 */
public record EmailDispatchRequestedEvent(
        String eventType,
        String recipientEmail,
        String recipientName,
        String language,
        String dedupKey,
        String subject,
        String body,
        Map<String, String> templateVars
) {}
