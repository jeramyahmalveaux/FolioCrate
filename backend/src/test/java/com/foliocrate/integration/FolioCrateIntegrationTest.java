package com.foliocrate.integration;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import com.foliocrate.repository.DocumentRepository;
import com.foliocrate.repository.UserRepository;

import java.nio.file.Path;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import java.util.UUID;
import org.springframework.http.MediaType;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

import java.util.Optional;
import com.foliocrate.model.User;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import com.foliocrate.model.Document;
import java.nio.file.Files;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import com.fasterxml.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertFalse;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:postgresql://127.0.0.1:1/foliocrate_test",
    "spring.jpa.hibernate.ddl-auto=validate"
})
@Testcontainers
@AutoConfigureMockMvc
class FolioCrateIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres =
        new PostgreSQLContainer<>("postgres:17-alpine")
            .withDatabaseName("foliocrate_test");
    
    @TempDir
    static Path uploadDirectory;

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry){
        registry.add("foliocrate.storage.upload-dir", () -> uploadDirectory.toString());

    }

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void shouldConnectToTestDatabase() {
        String databaseName = jdbcTemplate.queryForObject(
            "SELECT current_database()",
            String.class
        );

        assertEquals("foliocrate_test", databaseName);
    }

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;
    @Test
    void registerUser_shouldPersistNewUser() throws Exception {
        // Arrange
        String email = UUID.randomUUID() + "@example.com";
        String password = "TestPassword123!";

        String requestBody = createRequestBody(email, password);

        // Act and Assert
        mockMvc.perform(post("/api/auth/register")
            .with(csrf())
            .contentType(MediaType.APPLICATION_JSON)
            .content(requestBody))
            .andExpect(status().isCreated());

        Optional<User> registeredUser = userRepository.findByEmail(email);
        assertTrue(registeredUser.isPresent());
        User user = registeredUser.get();
        assertNotEquals(password, user.getPasswordHash());
        assertTrue(passwordEncoder.matches(password, user.getPasswordHash()));
    }

    @Test
    void getDocuments_shouldReturnUnauthenticatedRequest() throws Exception {
        mockMvc.perform(get("/api/documents"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void loginUser_shouldGrantAccessToProtectedEndpoints() throws Exception {
        // Arrange
        String email = UUID.randomUUID() + "@example.com";
        String password = "TestPassword123!";

        registerUser(email, password);
        
        // Act
        MockHttpSession session = loginUser(email, password);

        // Assert
        mockMvc.perform(get("/api/documents")
            .session(session))
            .andExpect(status().isOk());
    }

    @Test
    void uploadDocument_shouldPersistFileAndMetadata() throws Exception {
        // Arrange
        String email = UUID.randomUUID() + "@example.com";
        String password = "TestPassword123!";
        registerUser(email, password);
        MockHttpSession session = loginUser(email, password);

        MockMultipartFile file = new MockMultipartFile(
            "file", 
            "example.pdf", 
            "application/pdf", 
            new byte[]{1, 2, 3}
        );

        // Act
        MvcResult uploadResult = mockMvc.perform(multipart("/api/documents/upload")
            .file(file)
            .session(session)
            .with(csrf()))
            .andExpect(status().isOk())
            .andReturn();
        
        UUID documentId = UUID.fromString(
            objectMapper.readTree(
                uploadResult.getResponse().getContentAsString()
            ).get("id").asText()
        );
        Document document = documentRepository.findById(documentId).orElse(null);
        assertNotNull(document);
        assertEquals("example.pdf", document.getOriginalFilename());
        assertEquals("application/pdf", document.getContentType());
        assertEquals(file.getSize(), document.getSizeBytes());

        Path storedFile = uploadDirectory.resolve(document.getStorageKey());
        assertTrue(Files.isRegularFile(storedFile));
        assertArrayEquals(file.getBytes(), Files.readAllBytes(storedFile));

        User owner = userRepository.findByEmail(email).orElseThrow();
        assertTrue(documentRepository.findByIdAndOwner_Id(documentId, owner.getId()).isPresent());
    }

    @Test
    void getDocument_shouldRejectNonOwner() throws Exception {
        // Arrange
        String emailA = UUID.randomUUID() + "@example.com";
        String emailB = UUID.randomUUID() + "@example.com";
        String password = "TestPassword123!";
        registerUser(emailA, password);
        registerUser(emailB, password);
        MockHttpSession sessionA = loginUser(emailA, password);
        MockHttpSession sessionB = loginUser(emailB, password);

        MockMultipartFile file = new MockMultipartFile(
            "file", 
            "example.pdf", 
            "application/pdf", 
            new byte[]{1, 2, 3}
        );
        UUID documentId = uploadDocument(sessionA, file);

        // Act and Assert
        mockMvc.perform(get("/api/documents/{id}", documentId)
            .session(sessionA))
            .andExpect(status().isOk());
        
        mockMvc.perform(get("/api/documents/{id}", documentId)
            .session(sessionB))
            .andExpect(status().isNotFound());
    }

    @Test
    void downloadDocument_shouldRejectNonOwner() throws Exception {
        // Arrange
        String emailA = UUID.randomUUID() + "@example.com";
        String emailB = UUID.randomUUID() + "@example.com";
        String password = "TestPassword123!";
        registerUser(emailA, password);
        registerUser(emailB, password);
        MockHttpSession sessionA = loginUser(emailA, password);
        MockHttpSession sessionB = loginUser(emailB, password);

        MockMultipartFile file = new MockMultipartFile(
            "file", 
            "example.pdf", 
            "application/pdf", 
            new byte[]{1, 2, 3}
        );
        UUID documentId = uploadDocument(sessionA, file);

        // Act and Assert
        mockMvc.perform(get("/api/documents/{id}/download", documentId)
            .session(sessionA))
            .andExpect(status().isOk())
            .andExpect(content().bytes(file.getBytes()));
        
        mockMvc.perform(get("/api/documents/{id}/download", documentId)
            .session(sessionB))
            .andExpect(status().isNotFound());
    }

    @Test
    void deleteDocument_shouldRejectNonOwner() throws Exception {
        // Arrange
        String emailA = UUID.randomUUID() + "@example.com";
        String emailB = UUID.randomUUID() + "@example.com";
        String password = "TestPassword123!";
        registerUser(emailA, password);
        registerUser(emailB, password);
        MockHttpSession sessionA = loginUser(emailA, password);
        MockHttpSession sessionB = loginUser(emailB, password);

        MockMultipartFile file = new MockMultipartFile(
            "file", 
            "example.pdf", 
            "application/pdf", 
            new byte[]{1, 2, 3}
        );
        UUID documentId = uploadDocument(sessionA, file);

        Document document = documentRepository.findById(documentId).orElseThrow();
        Path storedFile = uploadDirectory.resolve(document.getStorageKey());
        assertTrue(Files.isRegularFile(storedFile));


        // Act and Assert
        mockMvc.perform(delete("/api/documents/{id}", documentId)
            .session(sessionB)
            .with(csrf()))
            .andExpect(status().isNotFound());
        
        mockMvc.perform(delete("/api/documents/{id}", documentId)
            .session(sessionA)
            .with(csrf()))
            .andExpect(status().isNoContent());
        assertFalse(documentRepository.findById(documentId).isPresent());
        assertFalse(Files.isRegularFile(storedFile));
    }

    @Test
    void logoutUser_shouldInvalidateSession() throws Exception {
        // Arrange
        String email = UUID.randomUUID() + "@example.com";
        String password = "TestPassword123!";
        registerUser(email, password);
        MockHttpSession session = loginUser(email, password);
        // establish that the session works
        mockMvc.perform(get("/api/documents")
            .session(session))
            .andExpect(status().isOk());
        // logout
        mockMvc.perform(post("/api/auth/logout")
            .session(session)
            .with(csrf()))
            .andExpect(status().isNoContent());
        
        assertTrue(session.isInvalid());
        mockMvc.perform(get("/api/documents")
            .session(session))
            .andExpect(status().isUnauthorized());
        
    }

    private String createRequestBody(String email, String password) {
        return """
            {
                "email": "%s",
                "password": "%s"
            }
            """.formatted(email, password);
    }

    private void registerUser(String email, String password) throws Exception {
        mockMvc.perform(post("/api/auth/register")
            .with(csrf())
            .contentType(MediaType.APPLICATION_JSON)
            .content(createRequestBody(email, password)))
            .andExpect(status().isCreated());
    }

    private MockHttpSession loginUser(String email, String password) throws Exception {
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
            .with(csrf())
            .contentType(MediaType.APPLICATION_JSON)
            .content(createRequestBody(email, password)))
            .andExpect(status().isOk())
            .andReturn();

        MockHttpSession session = (MockHttpSession) loginResult.getRequest().getSession(false);
        assertNotNull(session);
        return session;
    }

    private UUID uploadDocument(MockHttpSession session, MockMultipartFile file) throws Exception {
        MvcResult uploadResult = mockMvc.perform(multipart("/api/documents/upload")
            .file(file)
            .session(session)
            .with(csrf()))
            .andExpect(status().isOk())
            .andReturn();
        
        return UUID.fromString(
            objectMapper.readTree(
                uploadResult.getResponse().getContentAsString()
            ).get("id").asText()
        );
    }

}