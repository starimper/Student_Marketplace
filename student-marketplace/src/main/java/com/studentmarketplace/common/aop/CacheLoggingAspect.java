package com.studentmarketplace.common.aop;

import com.github.benmanes.caffeine.cache.stats.CacheStats;
import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.AfterReturning;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.Caching;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Prints CACHE HIT / CACHE MISS / CACHE EVICT lines, so caching is visible in the console.
 * <p>
 * Runs outside Spring's CacheInterceptor (just below ServiceLoggingAspect), which means
 * its {@code proceed()} includes the actual cache lookup. Caffeine's hit/miss counters
 * are read before and after the call; the difference says whether this call was served
 * from the cache or had to execute the method.
 */
@Aspect
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class CacheLoggingAspect {

    private static final Logger log = LoggerFactory.getLogger(CacheLoggingAspect.class);

    private final CacheManager cacheManager;

    public CacheLoggingAspect(CacheManager cacheManager) {
        this.cacheManager = cacheManager;
    }

    @Around("@annotation(cacheable)")
    public Object logCacheCall(ProceedingJoinPoint pjp, Cacheable cacheable) throws Throwable {
        String method = pjp.getSignature().toShortString();
        String cacheName = firstName(cacheable.value(), cacheable.cacheNames());
        Cache cache = cacheName == null ? null : cacheManager.getCache(cacheName);
        CacheStats before = stats(cache);

        Object result = pjp.proceed();

        CacheStats after = stats(cache);
        if (before != null && after != null) {
            long hits = after.hitCount() - before.hitCount();
            long misses = after.missCount() - before.missCount();
            if (hits > 0) {
                log.info("CACHE HIT   {} <- '{}'", method, cacheName);
            } else if (misses > 0) {
                log.info("CACHE MISS  {} -> loaded, stored in '{}'", method, cacheName);
            }
        }
        return result;
    }

    @AfterReturning("@annotation(cacheEvict)")
    public void logCacheEviction(JoinPoint jp, CacheEvict cacheEvict) {
        logEviction(jp, cacheEvict);
    }

    /** Several annotations grouped with @Caching (used where one method clears more than one cache). */
    @AfterReturning("@annotation(caching)")
    public void logGroupedEvictions(JoinPoint jp, Caching caching) {
        for (CacheEvict cacheEvict : caching.evict()) {
            logEviction(jp, cacheEvict);
        }
    }

    private static void logEviction(JoinPoint jp, CacheEvict cacheEvict) {
        String[] names = cacheEvict.value().length > 0 ? cacheEvict.value() : cacheEvict.cacheNames();
        log.info("CACHE EVICT {} -> {}", jp.getSignature().toShortString(), String.join(", ", names));
    }

    /** @Cacheable declares value() and cacheNames() as aliases; a raw annotation has only value() set. */
    private static String firstName(String[] value, String[] cacheNames) {
        if (value.length > 0) {
            return value[0];
        }
        return cacheNames.length == 0 ? null : cacheNames[0];
    }

    private static CacheStats stats(Cache cache) {
        if (cache == null) {
            return null;
        }
        Object nativeCache = cache.getNativeCache();
        return nativeCache instanceof com.github.benmanes.caffeine.cache.Cache<?, ?> caffeine
                ? caffeine.stats()
                : null;
    }
}
