package com.mirror;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class MirrorApplication {
    public static void main(String[] args) {
        SpringApplication.run(MirrorApplication.class, args);
    }
// minor tweak: configuration check updates
}
