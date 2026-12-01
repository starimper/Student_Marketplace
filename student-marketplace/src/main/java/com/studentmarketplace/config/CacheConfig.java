package com.studentmarketplace.config;

import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.CachingConfigurer;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.cache.interceptor.KeyGenerator;
import org.springframework.cache.interceptor.SimpleKeyGenerator;
import org.springframework.cache.transaction.TransactionAwareCacheManagerProxy;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.Pageable;

import java.time.Duration;

/**
 * In-memory cache for data that is read on almost every request and changes rarely.
 * <p>
 * Caffeine keeps the cache bounded and expires entries even if an eviction is missed:
 * max 1000 entries per cache, 10 minutes after write. {@code recordStats()} is what the
 * {@link com.studentmarketplace.common.aop.CacheLoggingAspect} uses to print HIT/MISS lines.
 * <p>
 * {@link TransactionAwareCacheManagerProxy} delays puts and evictions until after the
 * surrounding transaction commits, so a rolled-back request never pollutes the cache.
 */
@Configuration
@EnableCaching
public class CacheConfig implements CachingConfigurer {

    public static final String CATEGORIES = "categories";
    public static final String USERS = "users";
    public static final String CLIENT_USERS = "client-users";
    public static final String LISTINGS = "listings";
    public static final String LISTING_DETAILS = "listing-details";

    @Bean
    @Override
    public CacheManager cacheManager() {
        CaffeineCacheManager manager = new CaffeineCacheManager(
                CATEGORIES, USERS, CLIENT_USERS, LISTINGS, LISTING_DETAILS);
        manager.setCaffeine(Caffeine.newBuilder()
                .maximumSize(1000)
                .expireAfterWrite(Duration.ofMinutes(10))
                .recordStats());
        return new TransactionAwareCacheManagerProxy(manager);
    }

    /**
     * A Pageable's equals() only compares page number and size, not the sort order.
     * Without this generator "?sort=priceKzt,asc" and "?sort=priceKzt,desc" would share
     * one cache entry. The sort is added to the key before the default key is built.
     */
    @Override
    public KeyGenerator keyGenerator() {
        SimpleKeyGenerator delegate = new SimpleKeyGenerator();
        return (target, method, params) -> {
            Object[] normalized = new Object[params.length];
            for (int i = 0; i < params.length; i++) {
                normalized[i] = params[i] instanceof Pageable pageable
                        ? pageable.getPageNumber() + ":" + pageable.getPageSize() + ":" + pageable.getSort()
                        : params[i];
            }
            return delegate.generate(target, method, normalized);
        };
    }
}
