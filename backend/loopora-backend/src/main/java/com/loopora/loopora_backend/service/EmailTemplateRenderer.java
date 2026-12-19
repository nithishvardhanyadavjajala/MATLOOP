package com.loopora.loopora_backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Map;

/**
 * Generates MATLOOP brand-aligned responsive table-based HTML email templates
 * alongside clean plain-text alternatives across all transactional workflows.
 */
@Component
public class EmailTemplateRenderer {

    private static final DateTimeFormatter DISPLAY_FMT =
            DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm z");

    @Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    @Value("${app.timezone:Asia/Kolkata}")
    private String displayTimezone;

    public RenderedEmail render(
            String eventType,
            String recipientName,
            String language,
            String subject,
            String plainBody,
            Map<String, String> vars) {
        Map<String, String> safeVars = vars != null ? vars : Map.of();
        String baseUrl = frontendUrl.replaceAll("/+$", "");
        String safeName = escapeHtml(recipientName != null && !recipientName.isBlank() ? recipientName : "Organization Partner");
        String timestamp = formatTimestamp();

        String ctaLabel = resolveCtaLabel(eventType);
        String ctaUrl = resolveCtaUrl(eventType, baseUrl, safeVars);
        String reference = resolveReference(eventType, safeVars);
        boolean isOtp = "DELIVERY_OTP".equals(eventType);
        String otpCode = safeVars.get("otp");

        StringBuilder detailsRows = new StringBuilder();
        appendRow(detailsRows, "Organization", safeVars.get("organization"));
        appendRow(detailsRows, "Supplier", safeVars.get("supplierOrg"));
        appendRow(detailsRows, "Buyer", safeVars.get("buyerOrg"));
        appendRow(detailsRows, "Material", safeVars.get("materialTitle"));
        appendRow(detailsRows, "Category", safeVars.get("category"));
        appendRow(detailsRows, "Quantity", safeVars.get("quantity"));
        appendRow(detailsRows, "Agreed Price", safeVars.get("price"));
        appendRow(detailsRows, "Schedule", safeVars.get("schedule"));
        appendRow(detailsRows, "Location", safeVars.get("location"));
        appendRow(detailsRows, "Status", safeVars.get("status"));
        appendRow(detailsRows, "Next Action", safeVars.get("nextAction"));

        String detailsSection = detailsRows.length() > 0
                ? "<table role=\"presentation\" width=\"100%%\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:20px 0;border:1px solid #E2E3DC;border-radius:8px;background:#F5F2EC;\">"
                + detailsRows
                + "</table>"
                : "";

        String otpSection = isOtp && otpCode != null && !otpCode.isBlank()
                ? "<table role=\"presentation\" width=\"100%%\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:22px 0;background:#153735;border-radius:10px;border:2px solid #A8E63A;\">"
                + "<tr><td style=\"padding:22px;text-align:center;\">"
                + "<div style=\"font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#A8E63A;font-weight:700;margin-bottom:8px;\">6-DIGIT HANDOVER VERIFICATION CODE</div>"
                + "<div style=\"font-family:monospace;font-size:34px;letter-spacing:8px;font-weight:800;color:#FFFFFF;margin:6px 0;\">" + escapeHtml(otpCode) + "</div>"
                + "<div style=\"font-size:12px;color:#F3ECE9;\">Share ONLY with the supplying representative at physical handover. Valid for 10 minutes and invalidates if rescheduled.</div>"
                + "</td></tr></table>"
                : ("EMAIL_VERIFICATION".equals(eventType) && safeVars.containsKey("verifyToken")
                ? "<table role=\"presentation\" width=\"100%%\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:18px 0;background:#F5F2EC;border-radius:10px;border:1px solid #E2E3DC;\">"
                + "<tr><td style=\"padding:16px 18px;\">"
                + "<div style=\"font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#234E4B;font-weight:700;margin-bottom:6px;\">MANUAL VERIFICATION TOKEN</div>"
                + "<div style=\"font-family:monospace;font-size:12px;word-break:break-all;color:#171B19;background:#FFFFFF;padding:10px 12px;border-radius:6px;border:1px solid #E2E3DC;\">"
                + escapeHtml(safeVars.get("verifyToken"))
                + "</div>"
                + "</td></tr></table>"
                : "");

        String buttonSection = ctaUrl != null && !ctaUrl.isBlank()
                ? "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:24px 0 8px 0;\"><tr>"
                + "<td align=\"center\" bgcolor=\"#A8E63A\" style=\"border-radius:8px;\">"
                + "<a href=\"" + escapeHtml(ctaUrl) + "\" target=\"_blank\" style=\"display:inline-block;padding:13px 26px;font-family:'Inter',Arial,sans-serif;font-size:14px;font-weight:700;color:#171B19;text-decoration:none;border-radius:8px;\">"
                + escapeHtml(ctaLabel)
                + "</a></td></tr></table>"
                : "";

        String cleanPlainBody = plainBody != null
                ? plainBody.replaceFirst("(?is)^\\s*hello\\s+[^,\\n]+,\\s*\\n*", "")
                : "";
        String formattedBodyHtml = escapeHtml(cleanPlainBody).replace("\n", "<br/>");

        if ("EMAIL_VERIFICATION".equals(eventType)) {
            String orgName = safeVars.getOrDefault("organization", "your organization");
            formattedBodyHtml = "Please confirm your organization email address for <strong>"
                    + escapeHtml(orgName)
                    + "</strong> to activate workspace sign-in and verified organization trust status.<br/><br/>"
                    + "Click the <strong>VERIFY MY EMAIL</strong> button below. This verification link is single-use and expires in <strong>24 hours</strong>.";
        }

        String html = """
                <!DOCTYPE html>
                <html lang="%s">
                <head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
                <body style="margin:0;padding:0;background-color:#F3ECE9;font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#171B19;">
                  <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background-color:#F3ECE9;padding:32px 12px;">
                    <tr>
                      <td align="center">
                        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%%;background:#FFFFFF;border:1px solid #E2E3DC;border-radius:12px;overflow:hidden;">
                          <tr>
                            <td style="background-color:#234E4B;padding:24px 28px;">
                              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
                                <tr>
                                  <td>
                                    <span style="display:inline-block;background:#A8E63A;color:#171B19;font-weight:800;font-size:14px;padding:5px 9px;border-radius:6px;vertical-align:middle;">M</span>
                                    <span style="color:#FFFFFF;font-size:18px;font-weight:800;letter-spacing:-0.3px;margin-left:8px;vertical-align:middle;">MATLOOP</span>
                                  </td>
                                  <td align="right" style="font-size:11px;font-family:monospace;color:#A8E63A;text-transform:uppercase;letter-spacing:1px;">
                                    %s
                                  </td>
                                </tr>
                              </table>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:30px 28px;">
                              <p style="margin:0 0 12px 0;font-size:12px;font-family:monospace;color:#737B76;text-transform:uppercase;letter-spacing:1px;">Reference: %s</p>
                              <h1 style="margin:0 0 16px 0;font-size:21px;line-height:1.3;color:#171B19;font-weight:800;">%s</h1>
                              <p style="margin:0 0 14px 0;font-size:14px;color:#171B19;">Hello <strong>%s</strong>,</p>
                              <div style="font-size:14px;line-height:1.65;color:#171B19;">%s</div>
                              %s
                              %s
                              %s
                              <p style="margin:22px 0 0 0;font-size:12px;color:#737B76;">Issued: %s</p>
                            </td>
                          </tr>
                          <tr>
                            <td style="background:#ECEAE3;padding:18px 28px;border-top:1px solid #E2E3DC;font-size:11px;line-height:1.6;color:#737B76;">
                              <strong style="color:#234E4B;">MATLOOP Circular Materials Exchange</strong> · Materials deserve another life.<br/>
                              Need help verifying or reviewing an exchange? Sign in at <a href="%s" style="color:#234E4B;">%s</a>.
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(
                escapeHtml(language != null ? language : "en"),
                escapeHtml(eventType != null ? eventType.replace('_', ' ') : "NOTIFICATION"),
                escapeHtml(reference),
                escapeHtml(subject),
                safeName,
                formattedBodyHtml,
                otpSection,
                detailsSection,
                buttonSection,
                escapeHtml(timestamp),
                escapeHtml(baseUrl),
                escapeHtml(baseUrl)
        );

        String fullPlain = plainBody + (ctaUrl != null ? "\n\nAction Link (" + ctaLabel + "): " + ctaUrl : "")
                + "\nReference: " + reference + "\nTimestamp: " + timestamp;

        return new RenderedEmail(fullPlain, html);
    }

    private String resolveCtaLabel(String eventType) {
        return switch (eventType) {
            case "EMAIL_VERIFICATION" -> "VERIFY MY EMAIL";
            case "REGISTRATION_CONFIRMATION", "ACCOUNT_SECURITY" -> "SIGN IN TO MATLOOP";
            case "LISTING_PUBLISHED", "LISTING_EXPIRED" -> "VIEW LISTINGS";
            case "BUYER_REQUEST", "COUNTER_OFFER", "COUNTER_ACCEPTED", "SUPPLIER_RESPONSE",
                 "SUPPLIER_REJECTED", "BUYER_REJECTED", "REQUEST_CANCELLED" -> "OPEN REQUESTS & NEGOTIATION";
            case "EXCHANGE_PROPOSAL", "EXCHANGE_ACCEPTANCE" -> "OPEN DIRECT EXCHANGES";
            case "EXCHANGE_ACCEPTED", "COLLECTION_SCHEDULED", "EXCHANGE_RESCHEDULED", "COLLECTION_REMINDER",
                 "DELIVERY_OTP", "SHIPMENT_UPDATE", "OUT_FOR_DELIVERY", "HANDOVER_COMPLETED",
                 "HANDOVER_REMINDER", "OVERDUE_DELIVERY", "EXCHANGE_CANCELLED" -> "VIEW EXCHANGE & TRACKING";
            case "QUANTITY_DISCREPANCY", "EXCHANGE_DISPUTE", "EXCHANGE_VERIFIED",
                 "LISTING_FLAGGED", "LISTING_MODERATION" -> "OPEN VERIFICATION DETAILS";
            case "PAYMENT_CONFIRMED", "PAYMENT_FAILED" -> "VIEW EXCHANGE SETTLEMENT";
            default -> "OPEN MATLOOP WORKSPACE";
        };
    }

    private String resolveCtaUrl(String eventType, String baseUrl, Map<String, String> vars) {
        if ("EMAIL_VERIFICATION".equals(eventType) && vars.containsKey("verifyUrl")) {
            return vars.get("verifyUrl");
        }
        return switch (eventType) {
            case "REGISTRATION_CONFIRMATION", "ACCOUNT_SECURITY" -> baseUrl + "/login";
            case "LISTING_PUBLISHED", "LISTING_EXPIRED" -> vars.containsKey("listingId")
                    ? baseUrl + "/materials/" + vars.get("listingId")
                    : baseUrl + "/marketplace";
            case "BUYER_REQUEST", "COUNTER_OFFER", "COUNTER_ACCEPTED", "SUPPLIER_RESPONSE",
                 "SUPPLIER_REJECTED", "BUYER_REJECTED", "REQUEST_CANCELLED" -> baseUrl + "/requests";
            case "EXCHANGE_PROPOSAL", "EXCHANGE_ACCEPTANCE" -> baseUrl + "/direct-exchanges";
            case "LISTING_FLAGGED", "LISTING_MODERATION" -> baseUrl + "/verifier/workspace";
            case "EXCHANGE_ACCEPTED", "COLLECTION_SCHEDULED", "EXCHANGE_RESCHEDULED", "COLLECTION_REMINDER",
                 "DELIVERY_OTP", "SHIPMENT_UPDATE", "OUT_FOR_DELIVERY", "HANDOVER_COMPLETED",
                 "HANDOVER_REMINDER", "OVERDUE_DELIVERY", "QUANTITY_DISCREPANCY", "EXCHANGE_DISPUTE",
                 "EXCHANGE_VERIFIED", "EXCHANGE_CANCELLED", "PAYMENT_CONFIRMED", "PAYMENT_FAILED" -> baseUrl + "/exchanges";
            default -> baseUrl;
        };
    }

    private String resolveReference(String eventType, Map<String, String> vars) {
        if (vars.containsKey("exchangeId")) return "EX-" + vars.get("exchangeId");
        if (vars.containsKey("directExchangeId")) return "DX-" + vars.get("directExchangeId");
        if (vars.containsKey("requestId")) return "REQ-" + vars.get("requestId");
        if (vars.containsKey("listingId")) return "MAT-" + vars.get("listingId");
        return eventType != null ? eventType : "MATLOOP";
    }

    private void appendRow(StringBuilder sb, String label, String val) {
        if (val == null || val.isBlank()) return;
        sb.append("<tr>")
          .append("<td style=\"padding:8px 14px;font-size:12px;color:#737B76;border-bottom:1px solid #E2E3DC;width:36%;font-weight:600;\">")
          .append(escapeHtml(label))
          .append("</td>")
          .append("<td style=\"padding:8px 14px;font-size:12px;color:#171B19;border-bottom:1px solid #E2E3DC;\">")
          .append(escapeHtml(val))
          .append("</td>")
          .append("</tr>");
    }

    private String formatTimestamp() {
        try {
            return Instant.now().atZone(ZoneId.of(displayTimezone)).format(DISPLAY_FMT);
        } catch (Exception ex) {
            return Instant.now().toString();
        }
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }

    public record RenderedEmail(String plainText, String html) {}
}
