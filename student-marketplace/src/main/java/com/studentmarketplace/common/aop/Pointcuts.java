package com.studentmarketplace.common.aop;

import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Pointcut;
import org.springframework.stereotype.Component;

/** Reusable pointcuts for the cross-cutting concerns (logging, timing). */
@Aspect
@Component
public class Pointcuts {

    /**
     * Every public service method. JwtService is excluded because it runs on every
     * authenticated request and would flood the log with entry/exit lines.
     */
    @Pointcut("execution(public * com.studentmarketplace..*Service.*(..))"
            + " && !within(com.studentmarketplace.security..*)")
    public void serviceLayer() {
    }
}
