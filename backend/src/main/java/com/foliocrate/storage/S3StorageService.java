package com.foliocrate.storage;

import org.springframework.stereotype.Service;
import org.springframework.context.annotation.Profile;
import software.amazon.awssdk.services.s3.S3Client;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.core.sync.RequestBody;
import java.util.UUID;

import org.springframework.core.io.Resource;
import org.springframework.core.io.ByteArrayResource;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;

@Service
@Profile("prod")

public class S3StorageService implements StorageService {
    private final S3Client s3Client;
    private final String bucketName;
    public S3StorageService(S3Client s3Client,
                            @Value("${foliocrate.storage.s3.bucket}") String bucketName) {
        this.s3Client = s3Client;
        this.bucketName = bucketName;
    }

    @Override
    public String store(MultipartFile file) {
        try {
            String storageKey = UUID.randomUUID().toString();
            PutObjectRequest putObjectRequest = PutObjectRequest.builder()
                .bucket(bucketName)
                .key(storageKey)
                .contentType(file.getContentType())
                .build();

            s3Client.putObject(putObjectRequest, RequestBody.fromBytes(file.getBytes()));

            return storageKey;
        } catch (Exception e) {
            throw new RuntimeException("Failed to store file in S3", e);
        }
    }

    @Override
    public Resource load(String storageKey) {
        try {
            GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(bucketName)
                .key(storageKey)
                .build();

            byte[] bytes = s3Client.getObjectAsBytes(getObjectRequest).asByteArray();
            return new ByteArrayResource(bytes);
        } catch (Exception e) {
            throw new RuntimeException("Failed to load resource from S3", e);
        }
    }

    @Override
    public void delete(String storageKey) {
        try {
            DeleteObjectRequest deleteObjectRequest = DeleteObjectRequest.builder()
                .bucket(bucketName)
                .key(storageKey)
                .build();

            s3Client.deleteObject(deleteObjectRequest);
            
        } catch (Exception e) {
            throw new RuntimeException("Failed to delete resource from S3", e);
        }
    }
}
