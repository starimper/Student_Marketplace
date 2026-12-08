package com.studentmarketplace.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

import java.io.IOException;

/**
 * One-service deployment (Render): the built React app is packed into the jar under /static.
 * Real files (JS, CSS, images) are served as they are; any other path that is not an API call
 * gets index.html, so React Router can open /admin, /listing/L-101 and so on after a page reload.
 * Without a built frontend in the jar (local development) nothing changes: index.html is missing.
 */
@Configuration
public class SpaConfig implements WebMvcConfigurer {

    private static final Resource INDEX = new ClassPathResource("/static/index.html");

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .resourceChain(true)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource getResource(String path, Resource location) throws IOException {
                        Resource file = location.createRelative(path);
                        if (file.exists() && file.isReadable()) {
                            return file;
                        }
                        boolean backendPath = path.startsWith("api/") || path.startsWith("actuator")
                                || path.startsWith("v3/") || path.startsWith("swagger-ui");
                        return backendPath || !INDEX.exists() ? null : INDEX;
                    }
                });
    }
}
