package com.loopora.loopora_backend;

import com.loopora.loopora_backend.dto.request.RegisterRequest;
import com.loopora.loopora_backend.entity.EmailVerificationToken;
import com.loopora.loopora_backend.entity.enums.UserRole;
import com.loopora.loopora_backend.repository.EmailOutboxRepository;
import com.loopora.loopora_backend.repository.EmailVerificationTokenRepository;
import com.loopora.loopora_backend.repository.UserRepository;
import com.loopora.loopora_backend.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ReLoopSecurityAndApiTest {

    @LocalServerPort
    private int port;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AuthService authService;

    @Autowired
    private EmailVerificationTokenRepository verificationTokenRepository;

    @Autowired
    private EmailOutboxRepository outboxRepository;

    @Autowired
    private UserRepository userRepository;

    private final HttpClient client = HttpClient.newHttpClient();

    private String url(String path) {
        return "http://localhost:" + port + path;
    }

    private HttpResponse<String> send(String method, String path, String body, String token) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create(url(path)))
                .header("Content-Type", "application/json");
        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        HttpRequest.BodyPublisher pub = body != null
                ? HttpRequest.BodyPublishers.ofString(body)
                : HttpRequest.BodyPublishers.noBody();
        builder.method(method, pub);
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    @Test
    void fullHttpApiContractAndAuthorizationChecks() throws Exception {
        // 1. Unauthenticated access to protected endpoint -> 401
        HttpResponse<String> unauth = send("GET", "/api/exchange-requests", null, null);
        assertEquals(401, unauth.statusCode());

        // 2. Register Supplier, Buyer -> verification required (no JWT yet, dual emails queued), then verify and log in
        String supReg = """
                {"name":"Http Supplier","email":"http-sup@test.local","password":"Password@1","role":"SUPPLIER","organizationName":"Http Woodworks","city":"Bengaluru"}
                """;
        HttpResponse<String> supRes = send("POST", "/api/auth/register", supReg, null);
        assertEquals(201, supRes.statusCode());
        JsonNode supRegJson = objectMapper.readTree(supRes.body());
        assertFalse(supRegJson.get("verificationRequired").asBoolean());
        assertFalse(supRegJson.get("token").isNull());

        // Verify optional welcome email was queued in email_outbox
        long supId = supRegJson.get("user").get("id").asLong();
        assertTrue(outboxRepository.existsByDedupKey("REG_CONFIRM_" + supId));

        HttpResponse<String> supLoginRes = send("POST", "/api/auth/login",
                "{\"email\":\"http-sup@test.local\",\"password\":\"Password@1\"}", null);
        assertEquals(200, supLoginRes.statusCode());
        String supToken = objectMapper.readTree(supLoginRes.body()).get("token").asText();

        String buyReg = """
                {"name":"Http Buyer","email":"http-buy@test.local","password":"Password@1","role":"BUYER","organizationName":"Http Makers","city":"Bengaluru"}
                """;
        HttpResponse<String> buyRes = send("POST", "/api/auth/register", buyReg, null);
        assertEquals(201, buyRes.statusCode());
        long buyId = objectMapper.readTree(buyRes.body()).get("user").get("id").asLong();
        EmailVerificationToken buyVerTok = new EmailVerificationToken();
        buyVerTok.setUser(userRepository.findById(buyId).orElseThrow());
        buyVerTok.setTokenHash(AuthService.sha256Hex("http-buy-verify-token"));
        buyVerTok.setExpiresAt(Instant.now().plusSeconds(3600));
        verificationTokenRepository.save(buyVerTok);
        assertEquals(200, send("POST", "/api/auth/verify-email", "{\"token\":\"http-buy-verify-token\"}", null).statusCode());
        HttpResponse<String> buyLoginRes = send("POST", "/api/auth/login",
                "{\"email\":\"http-buy@test.local\",\"password\":\"Password@1\"}", null);
        assertEquals(200, buyLoginRes.statusCode());
        String buyToken = objectMapper.readTree(buyLoginRes.body()).get("token").asText();

        // Brand-new buyer org report MUST be completely zero (scoped, never global)
        HttpResponse<String> newOrgReport = send("GET", "/api/reports/circularity", null, buyToken);
        assertEquals(200, newOrgReport.statusCode());
        JsonNode newOrgReportJson = objectMapper.readTree(newOrgReport.body());
        assertEquals(0, newOrgReportJson.get("totalListings").asLong());
        assertEquals(0.0, newOrgReportJson.get("totalListedQuantity").asDouble());
        assertEquals(0.0, newOrgReportJson.get("totalVerifiedQuantity").asDouble());

        String verReg = """
                {"name":"Http Verifier","email":"http-ver@test.local","password":"Password@1","role":"NETWORK_VERIFIER","organizationName":"Http Trust","city":"Bengaluru"}
                """;
        HttpResponse<String> publicVerRes = send("POST", "/api/auth/register", verReg, null);
        assertEquals(403, publicVerRes.statusCode());

        String verToken = authService.provisionVerifierForSetup(new RegisterRequest(
                "Http Verifier", "http-ver@test.local", "Password@1", UserRole.NETWORK_VERIFIER,
                "Http Trust", "Verifier", null, null, "Bengaluru", "560001")).token();

        // Verifier isolation checks: cannot access buyer/supplier requests, can access verifier health
        assertEquals(403, send("GET", "/api/exchange-requests", null, verToken).statusCode());
        HttpResponse<String> healthRes = send("GET", "/api/verifier/health", null, verToken);
        assertEquals(200, healthRes.statusCode());
        assertEquals("UP", objectMapper.readTree(healthRes.body()).get("status").asText());
        assertEquals(403, send("GET", "/api/verifier/health", null, supToken).statusCode());

        // 3. Validation error (negative quantity & missing fields) -> 400 with fieldErrors
        String badListing = """
                {"title":"","category":"WOOD","description":"desc","composition":"pine","quantity":-5,"unit":"kg","conditionGrade":"GOOD","location":"Yard","pickupTerms":"Dock"}
                """;
        HttpResponse<String> badRes = send("POST", "/api/material-listings", badListing, supToken);
        assertEquals(400, badRes.statusCode());
        assertTrue(objectMapper.readTree(badRes.body()).has("fieldErrors"));

        // 4. Role enforcement: Buyer cannot create material listing -> 403
        String validListing = """
                {"title":"Reusable Steel Racks","category":"METAL","description":"Clean warehouse racks","composition":"Galvanized steel","dimensions":"2m x 1m","quantity":20,"unit":"units","conditionGrade":"LIKE_NEW","location":"Peenya Dock 3","city":"Bengaluru","latitude":13.0285,"longitude":77.5197,"pickupTerms":"Flatbed pickup"}
                """;
        HttpResponse<String> buyerCreateRes = send("POST", "/api/material-listings", validListing, buyToken);
        assertEquals(403, buyerCreateRes.statusCode());

        // 5. Supplier creates listing -> 201 and uploads image directly into DB
        HttpResponse<String> createdRes = send("POST", "/api/material-listings", validListing, supToken);
        assertEquals(201, createdRes.statusCode());
        long listingId = objectMapper.readTree(createdRes.body()).get("id").asLong();

        String boundary = "----MatloopBoundary123";
        byte[] pngSample = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
        String partHeader = "--" + boundary + "\r\n"
                + "Content-Disposition: form-data; name=\"files\"; filename=\"sample.png\"\r\n"
                + "Content-Type: image/png\r\n\r\n";
        String partFooter = "\r\n--" + boundary + "--\r\n";
        byte[] multipartBody = new byte[partHeader.length() + pngSample.length + partFooter.length()];
        System.arraycopy(partHeader.getBytes(), 0, multipartBody, 0, partHeader.length());
        System.arraycopy(pngSample, 0, multipartBody, partHeader.length(), pngSample.length);
        System.arraycopy(partFooter.getBytes(), 0, multipartBody, partHeader.length() + pngSample.length, partFooter.length());

        HttpRequest uploadReq = HttpRequest.newBuilder()
                .uri(URI.create(url("/api/material-listings/" + listingId + "/images")))
                .header("Authorization", "Bearer " + supToken)
                .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                .POST(HttpRequest.BodyPublishers.ofByteArray(multipartBody))
                .build();
        HttpResponse<String> uploadRes = client.send(uploadReq, HttpResponse.BodyHandlers.ofString());
        assertEquals(201, uploadRes.statusCode());
        String uploadedUrl = objectMapper.readTree(uploadRes.body()).get("images").get(0).get("fileUrl").asText();
        HttpResponse<byte[]> fetchedImg = client.send(
                HttpRequest.newBuilder().uri(URI.create(url(uploadedUrl))).GET().build(),
                HttpResponse.BodyHandlers.ofByteArray());
        assertEquals(200, fetchedImg.statusCode());
        assertArrayEquals(pngSample, fetchedImg.body());

        // 6. Search listings (including distance & relevance) -> 200; invalid enum -> 400
        HttpResponse<String> searchRes = send("GET", "/api/material-listings?category=METAL&condition=LIKE_NEW&lat=12.9716&lng=77.5946&maxDistanceKm=20&sort=relevance&page=0", null, buyToken);
        assertEquals(200, searchRes.statusCode());
        JsonNode searchJson = objectMapper.readTree(searchRes.body());
        assertTrue(searchJson.get("totalElements").asLong() >= 1);
        assertTrue(searchJson.get("content").get(0).get("distanceKm").asDouble() > 0);

        HttpResponse<String> badQueryRes = send("GET", "/api/material-listings?category=NOT_A_CATEGORY", null, buyToken);
        assertEquals(400, badQueryRes.statusCode());

        // OpenAPI & Swagger UI endpoints
        assertEquals(200, send("GET", "/v3/api-docs", null, null).statusCode());
        assertEquals(200, send("GET", "/swagger-ui.html", null, null).statusCode());

        // 7. Missing listing -> 404
        HttpResponse<String> notFoundRes = send("GET", "/api/material-listings/999999", null, buyToken);
        assertEquals(404, notFoundRes.statusCode());

        // 8. Buyer requests 10 units -> 201
        HttpResponse<String> reqRes = send("POST", "/api/material-listings/" + listingId + "/requests",
                "{\"requestedQty\":10,\"proposedTerms\":\"Pickup Friday\",\"fulfillmentMode\":\"LOCAL_COLLECTION\",\"preferredPickupDate\":\"" + java.time.LocalDate.now().plusDays(2) + "\"}", buyToken);
        assertEquals(201, reqRes.statusCode());
        long reqId = objectMapper.readTree(reqRes.body()).get("id").asLong();

        // 9. Supplier accepts request -> 200, creates exchange
        HttpResponse<String> acceptRes = send("PATCH", "/api/exchange-requests/" + reqId,
                "{\"action\":\"ACCEPT\",\"message\":\"Approved\"}", supToken);
        assertEquals(200, acceptRes.statusCode());
        long exchangeId = objectMapper.readTree(acceptRes.body()).get("exchangeId").asLong();

        // 10. Supplier cannot edit listing after quantity committed -> 409
        HttpResponse<String> editLocked = send("PUT", "/api/material-listings/" + listingId, validListing, supToken);
        assertEquals(409, editLocked.statusCode());

        // 11. Two-party matching handover -> 201, then Verifier verifies -> 200
        HttpResponse<String> supHandover = send("POST", "/api/exchanges/" + exchangeId + "/handover",
                "{\"confirmedQty\":10,\"notes\":\"Loaded\"}", supToken);
        assertEquals(201, supHandover.statusCode());

        HttpResponse<String> buyHandover = send("POST", "/api/exchanges/" + exchangeId + "/handover",
                "{\"confirmedQty\":10,\"notes\":\"Received\"}", buyToken);
        assertEquals(201, buyHandover.statusCode());
        assertEquals("COMPLETED", objectMapper.readTree(buyHandover.body()).get("status").asText());

        HttpResponse<String> verifyRes = send("POST", "/api/exchanges/" + exchangeId + "/verify",
                "{\"decision\":\"VERIFIED\",\"verifiedQty\":10,\"notes\":\"Signed manifest\"}", verToken);
        assertEquals(200, verifyRes.statusCode());
        assertEquals("VERIFIED", objectMapper.readTree(verifyRes.body()).get("status").asText());

        // 12. Flag & Moderation check
        HttpResponse<String> flagRes = send("POST", "/api/material-listings/" + listingId + "/flags",
                "{\"reason\":\"MISCLASSIFIED\",\"description\":\"Check metal alloy grade\"}", buyToken);
        assertEquals(201, flagRes.statusCode());
        long flagId = objectMapper.readTree(flagRes.body()).get("id").asLong();

        HttpResponse<String> reviewRes = send("PATCH", "/api/flags/" + flagId + "/review",
                "{\"decision\":\"APPROVE_LISTING\",\"resolutionNotes\":\"Alloy spec confirmed\"}", verToken);
        assertEquals(200, reviewRes.statusCode());

        // 13. Circularity report & CSV export -> 200
        HttpResponse<String> reportRes = send("GET", "/api/reports/circularity", null, verToken);
        assertEquals(200, reportRes.statusCode());
        JsonNode reportJson = objectMapper.readTree(reportRes.body());
        assertTrue(reportJson.get("totalVerifiedQuantity").asDouble() >= 10.0);

        HttpResponse<String> csvRes = send("GET", "/api/reports/circularity/export", null, verToken);
        assertEquals(200, csvRes.statusCode());
        assertTrue(csvRes.body().contains("Exchange ID,Listing Title"));

        // 14. Notification center APIs: unread-count, filtered list, mark read, delete
        HttpResponse<String> unreadRes = send("GET", "/api/notifications/unread-count", null, buyToken);
        assertEquals(200, unreadRes.statusCode());
        assertTrue(objectMapper.readTree(unreadRes.body()).get("unreadCount").asLong() >= 1);

        HttpResponse<String> notifList = send("GET", "/api/notifications", null, buyToken);
        assertEquals(200, notifList.statusCode());
        JsonNode notifs = objectMapper.readTree(notifList.body());
        assertTrue(notifs.size() >= 1);
        long firstNotifId = notifs.get(0).get("id").asLong();
        assertTrue(notifs.get(0).has("actionRoute"));
        assertTrue(notifs.get(0).has("category"));

        assertEquals(200, send("PATCH", "/api/notifications/" + firstNotifId + "/read", null, buyToken).statusCode());
        // Other org cannot delete buyer's notification -> 403
        assertEquals(403, send("DELETE", "/api/notifications/" + firstNotifId, null, supToken).statusCode());
        // Owner can delete -> 200
        assertEquals(200, send("DELETE", "/api/notifications/" + firstNotifId, null, buyToken).statusCode());

        // 15. Verification status, Verifier SMTP diagnostic endpoint, and paginated Audit History
        HttpResponse<String> statusPub = send("GET", "/api/auth/verification-status?email=http-buy@test.local", null, null);
        assertEquals(200, statusPub.statusCode());
        assertFalse(objectMapper.readTree(statusPub.body()).get("authenticated").asBoolean());

        HttpResponse<String> statusAuth = send("GET", "/api/auth/verification-status", null, buyToken);
        assertEquals(200, statusAuth.statusCode());
        assertTrue(objectMapper.readTree(statusAuth.body()).get("emailVerified").asBoolean());

        assertEquals(403, send("POST", "/api/verifier/email/test", "{\"recipientEmail\":\"test@example.com\"}", supToken).statusCode());
        HttpResponse<String> smtpTestRes = send("POST", "/api/verifier/email/test", "{\"recipientEmail\":\"diag@matloop.test\"}", verToken);
        assertEquals(200, smtpTestRes.statusCode());
        assertEquals("NOT_CONFIGURED", objectMapper.readTree(smtpTestRes.body()).get("classification").asText());

        HttpResponse<String> auditRes = send("GET", "/api/verifier/audit-history?page=0&size=10", null, verToken);
        assertEquals(200, auditRes.statusCode());
        JsonNode auditLogsNode = objectMapper.readTree(auditRes.body()).get("logs");
        assertTrue(auditLogsNode.get("totalElements").asLong() >= 1);
    }
}
