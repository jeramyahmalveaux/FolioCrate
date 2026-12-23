package com.foliocrate.storage;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.DeleteObjectResponse;

import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.verify;

import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import org.springframework.core.io.Resource;

import static org.mockito.Mockito.when;
import static org.mockito.Mockito.any;

import software.amazon.awssdk.core.sync.RequestBody;


@ExtendWith(MockitoExtension.class)
class S3StorageServiceTest {

    @Mock
    private S3Client s3Client;

    private S3StorageService storageService;

    @BeforeEach
    void setUp() {
        storageService = new S3StorageService(
            s3Client, "test-bucket"
        );
    }

    @Test
    void store_shouldUploadFileAndReturnStorageKey() throws Exception {
        // Test implementation goes here
        MultipartFile file = new MockMultipartFile("file", "test.txt", "text/plain", "test content".getBytes());
        String storageKey = storageService.store(file);
        assertNotNull(storageKey);

        ArgumentCaptor<PutObjectRequest> requestCaptor =
            ArgumentCaptor.forClass(PutObjectRequest.class);

        ArgumentCaptor<RequestBody> bodyCaptor =
            ArgumentCaptor.forClass(RequestBody.class);

        verify(s3Client).putObject(
            requestCaptor.capture(),
            bodyCaptor.capture()
        );

        PutObjectRequest request = requestCaptor.getValue();
        assertEquals("test-bucket", request.bucket());
        assertEquals(storageKey, request.key());
        assertEquals(file.getContentType(), request.contentType());
        try (var input = bodyCaptor.getValue()
                .contentStreamProvider().newStream()) {
            assertArrayEquals(file.getBytes(), input.readAllBytes());
        }

    }

    @Test
    void load_shouldReturnStoredFile() throws Exception {
        
        String storageKey = "test-document";
        byte[] expectedBytes = new byte[]{1,2,3};

        ResponseBytes<GetObjectResponse> response =
            ResponseBytes.fromByteArray(
                GetObjectResponse.builder().build(),
                expectedBytes
            );

        when(s3Client.getObjectAsBytes(any(GetObjectRequest.class)))
            .thenReturn(response);

        Resource resource = storageService.load(storageKey);
        assertNotNull(resource);
        try (var input = resource.getInputStream()) {
            assertArrayEquals(expectedBytes, input.readAllBytes());
        }
        ArgumentCaptor<GetObjectRequest> requestCaptor =
            ArgumentCaptor.forClass(GetObjectRequest.class);

        verify(s3Client).getObjectAsBytes(requestCaptor.capture());

        GetObjectRequest request = requestCaptor.getValue();
        assertEquals("test-bucket", request.bucket());
        assertEquals(storageKey, request.key());
    }

    @Test
    void delete_shouldDeleteStoredFile() throws Exception {
        String storageKey = "test-document";

        storageService.delete(storageKey);

        ArgumentCaptor<DeleteObjectRequest> requestCaptor =
            ArgumentCaptor.forClass(DeleteObjectRequest.class);

        verify(s3Client).deleteObject(requestCaptor.capture());

        DeleteObjectRequest request = requestCaptor.getValue();
        assertEquals("test-bucket", request.bucket());
        assertEquals(storageKey, request.key());
    }
}