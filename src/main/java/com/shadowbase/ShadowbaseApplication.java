package com.shadowbase;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ShadowbaseApplication {

	public static void main(String[] args) {
		SpringApplication.run(ShadowbaseApplication.class, args);
	}
//tasklist | findstr java   check what process are running 
		//taskkill /F /IM java.exe /T  kill all java process
		//taskkill /F /IM javaw.exe /T  background process kill
}
/*
\c shadowbase

/*
Task							Command
Clean previous build			mvn clean
Compile code					mvn compile
Run tests						mvn test
Package as JAR					mvn clean package
Start Spring Boot				mvn spring-boot:run
Clean, package and skip tests	mvn clean package -DskipTests
Run packaged JAR				java -jar target/trustvault-0.0.1-SNAPSHOT.jar

Run this single PowerShell command in your VS Code terminal to kill all processes listening on ports, including 8080, 8081, and others:

Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | Where-Object { $_ -gt 0 } | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }*/

/*


shadowbase-backend/
│
├── src/main/java/com/shadowbase/
│   │
│   ├── ShadowBaseApplication.java
│   │
│   ├── config/
│   │   ├── CorsConfig.java
│   │   ├── DatabaseConfig.java
│   │   └── SecurityConfig.java
│   │
│   ├── dashboard/
│   │   ├── DashboardController.java
│   │   ├── DashboardService.java
│   │   └── dto/
│   │       └── DashboardResponse.java
│   │
│   ├── connection/
│   │   ├── ConnectionController.java
│   │   ├── ConnectionService.java
│   │   ├── ConnectionRepository.java
│   │   ├── DatabaseConnection.java
│   │   └── dto/
│   │
│   ├── query/
│   │   ├── QueryController.java
│   │   ├── QueryService.java
│   │   ├── QueryRepository.java
│   │   ├── QueryHistory.java
│   │   └── dto/
│   │       ├── QueryRequest.java
│   │       └── QueryResponse.java
│   │
│   ├── migration/
│   │   ├── MigrationController.java
│   │   ├── MigrationService.java
│   │   ├── MigrationRepository.java
│   │   ├── Migration.java
│   │   └── dto/
│   │
│   ├── console/
│   │   ├── ConsoleController.java
│   │   ├── ConsoleService.java
│   │   └── dto/
│   │
│   ├── history/
│   │   ├── HistoryController.java
│   │   └── HistoryService.java
│   │
│   ├── settings/
│   │   ├── SettingsController.java
│   │   └── SettingsService.java
│   │
│   └── common/
│       ├── exception/
│       └── response/
│
└── src/main/resources/
    ├── application.properties
    └── db/migration/
        ├── V1__create_connections.sql
        ├── V2__create_query_history.sql
        └── V3__create_migrations.sql 




		*/