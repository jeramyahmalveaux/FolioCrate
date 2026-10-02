package com.foliocrate.storage;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.core.io.Resource;
public interface StorageService {
    String store(MultipartFile file);
    Resource load(String storageKey);
    void delete(String storageKey);
}
