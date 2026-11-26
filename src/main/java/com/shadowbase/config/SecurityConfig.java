
package com.shadowbase.config;

import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import jakarta.servlet.Filter;

@Configuration
public class SecurityConfig {

    @Bean
    public FilterRegistrationBean<Filter> securityHeadersFilter() {

        FilterRegistrationBean<Filter> registration =
                new FilterRegistrationBean<>();

        Filter securityHeadersFilter = (request, response, chain) -> {

            jakarta.servlet.http.HttpServletResponse httpResponse =
                    (jakarta.servlet.http.HttpServletResponse) response;

            httpResponse.setHeader(
                    "X-Content-Type-Options", "nosniff");

            httpResponse.setHeader(
                    "X-Frame-Options", "DENY");

            httpResponse.setHeader(
                    "Referrer-Policy", "strict-origin-when-cross-origin");

            httpResponse.setHeader(
                    "Permissions-Policy", "camera=(), microphone=(), geolocation=()");

            chain.doFilter(request, response);
        };

        registration.setFilter(securityHeadersFilter);
        registration.addUrlPatterns("/*");
        registration.setOrder(1);

        return registration;
    }
}
