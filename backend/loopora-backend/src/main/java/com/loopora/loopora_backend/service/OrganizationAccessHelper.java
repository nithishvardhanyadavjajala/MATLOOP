package com.loopora.loopora_backend.service;

import com.loopora.loopora_backend.entity.BusinessProfile;
import com.loopora.loopora_backend.entity.User;
import com.loopora.loopora_backend.exception.EmailNotVerifiedException;
import com.loopora.loopora_backend.exception.ForbiddenOperationException;
import com.loopora.loopora_backend.repository.BusinessProfileRepository;
import org.springframework.stereotype.Component;

import java.util.Locale;

/**
 * Shared security helper enforcing single-account/multi-user organization isolation
 * so no user or coworker belonging to the same organization can purchase or swap
 * their own organization's listings.
 */
@Component
public class OrganizationAccessHelper {

    private final BusinessProfileRepository businessProfileRepository;

    public OrganizationAccessHelper(BusinessProfileRepository businessProfileRepository) {
        this.businessProfileRepository = businessProfileRepository;
    }

    public String getDisplayOrganizationName(User user) {
        if (user == null) return "";
        return businessProfileRepository.findByUserId(user.getId())
                .map(BusinessProfile::getOrganizationName)
                .filter(name -> name != null && !name.isBlank())
                .orElse(user.getName());
    }

    public String normalizeOrganizationName(User user) {
        if (user == null) return "";
        return businessProfileRepository.findByUserId(user.getId())
                .map(BusinessProfile::getOrganizationName)
                .map(OrganizationAccessHelper::normalize)
                .filter(s -> !s.isBlank())
                .orElse("user#" + user.getId());
    }

    public static String normalize(String raw) {
        if (raw == null) return "";
        return raw.trim().toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
    }

    public boolean isSameOrganization(User a, User b) {
        if (a == null || b == null) return false;
        if (a.getId() != null && a.getId().equals(b.getId())) return true;
        String orgA = normalizeOrganizationName(a);
        String orgB = normalizeOrganizationName(b);
        return !orgA.isBlank() && orgA.equals(orgB);
    }

    public void assertVerifiedAndDistinctOrganization(User actor, User counterparty, String sameOrgMessage) {
        if (actor == null || !actor.isEmailVerified()) {
            throw new EmailNotVerifiedException(
                    "Your organization email must be verified before initiating purchases or exchanges.");
        }
        if (isSameOrganization(actor, counterparty)) {
            throw new ForbiddenOperationException(sameOrgMessage);
        }
    }
}
