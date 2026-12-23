package com.foliocrate.storage;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.beans.factory.annotation.Value;
import java.net.MalformedURLException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import java.util.UUID;

import org.springframework.context.annotation.Profile;

@Service
@Profile("dev")
public class LocalStorageService implements StorageService {

    private final Path uploadLocation;

    public LocalStorageService(@Value("${foliocrate.storage.upload-dir}") String uploadDir) {
        this.uploadLocation = Paths.get(uploadDir);
    }

    @Override
    public String store(MultipartFile file) {
        try {
            Files.createDirectories(uploadLocation);
            String storageKey = UUID.randomUUID() + "-" + file.getOriginalFilename();
            Path destination = uploadLocation.resolve(storageKey);
            Files.copy(file.getInputStream(), destination);
            return storageKey;
        } catch (IOException e) {
            throw new RuntimeException("Failed to store file", e);
        }
    }

    @Override
    public void delete(String storageKey) {
        try {
            Path filePath = uploadLocation.resolve(storageKey);
            Files.deleteIfExists(filePath);
        } catch (IOException e) {
            throw new RuntimeException("Failed to delete file", e);
        }
    }
    @Override
    public Resource load(String storageKey) {
        try {
            Path filePath = uploadLocation.resolve(storageKey).normalize();
            Resource resource = new UrlResource(filePath.toUri());

            if (!resource.exists() || !resource.isReadable()) {
                throw new RuntimeException("File not found or not readable");
            }
            return resource;
        } catch (MalformedURLException e) {
            throw new RuntimeException("Failed to load file", e);
        }
    }
}
