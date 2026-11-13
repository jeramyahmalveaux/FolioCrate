package com.foliocrate.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record DocumentResponse(
    UUID id,
    String originalFilename,
    String contentType,
    long sizeBytes,
    LocalDateTime uploadedAt
) {}