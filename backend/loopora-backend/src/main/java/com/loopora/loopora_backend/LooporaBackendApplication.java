package com.loopora.loopora_backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class LooporaBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(LooporaBackendApplication.class, args);
	}

}
