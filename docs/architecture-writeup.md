# Evently Cloud Architecture Overview

The Evently platform is deployed on Amazon Web Services (AWS) using a highly available, fault-tolerant, and secure **3-tier architecture**. The infrastructure spans across two Availability Zones (AZs) in the `us-east-1` region, ensuring that the application remains operational even in the event of an infrastructure failure in a single data centre.

This document provides a brief explanation of the key architectural components and their roles in the system.

## 1. Network & Entry Tier (Public Subnets)

The outermost layer of the architecture manages incoming internet traffic and routes it securely into the private network.

*   **Virtual Private Cloud (VPC):** The entire infrastructure is encapsulated within a custom VPC (`10.0.0.0/16`), providing logical network isolation.
*   **Internet Gateway (IGW):** Allows communication between the VPC and the internet.
*   **Application Load Balancer (ALB):** Acts as the single point of entry for all user traffic. It is deployed across public subnets in both Availability Zones. The ALB receives HTTP requests on port 80 and intelligently distributes them across the healthy EC2 instances running in the private subnets.
*   **NAT Gateway:** Deployed in the public subnet to allow resources in the private subnets (like the EC2 instances) to initiate outbound connections to the internet (e.g., to download updates or interact with external APIs) while preventing unsolicited inbound connections from the internet.

## 2. Application Tier (Private Subnets)

The application tier houses the core computing resources responsible for running the Evently frontend and backend services. This tier is deployed in private subnets, meaning it cannot be accessed directly from the public internet.

*   **Auto Scaling Group (ASG):** Manages a fleet of Amazon EC2 instances (`t3.small`). The ASG is configured to maintain a minimum and desired capacity of 2 instances, scaling up to a maximum of 4 instances during periods of high traffic. The instances are distributed evenly across `us-east-1a` and `us-east-1b`.
*   **Compute Instances:** Each EC2 instance runs Ubuntu 24.04 LTS and hosts both the React frontend (served via Nginx as a reverse proxy) and the FastAPI backend (running on Uvicorn).
*   **Launch Template:** Defines the configuration for the EC2 instances launched by the ASG, including the AMI, instance type, and the `user-data` script that automatically provisions the application environment upon boot.
*   **IAM Role Integration:** Instances are assigned an IAM role (`LabInstanceProfile`) that grants them secure, session-based access to interact with S3 buckets without requiring hardcoded AWS credentials.

## 3. Data Tier (Private Subnets)

The data tier is strictly isolated in its own private subnets and handles persistent storage for the application's relational data.

*   **Amazon RDS (MySQL 8.0):** The primary relational database (`db.t3.micro`) stores all structured data, including user accounts, event details, and application state.
*   **Multi-AZ Deployment:** The RDS instance is configured for Multi-AZ, meaning a synchronous standby replica is automatically maintained in a different Availability Zone. In the event of a primary database failure or planned maintenance, AWS automatically fails over to the standby replica without manual intervention, ensuring zero data loss and minimal downtime.

## 4. Storage Tier (Amazon S3)

Amazon Simple Storage Service (S3) is used for object storage, decoupled from the compute instances to ensure statelessness and durability.

*   **Deploy Bucket (`evently-deploy-ayati-2026`):** A private bucket used to store deployment artefacts, including the application source code and pre-built frontend distribution files. EC2 instances pull from this bucket during their automated startup sequence.
*   **Media Bucket (`evently-media-ayati-2026`):** A publicly accessible bucket configured with Cross-Origin Resource Sharing (CORS). It is used to store and serve user-uploaded media, such as event poster images, directly to the users' browsers, offloading this bandwidth from the EC2 instances.

## 5. Security Architecture

Security is implemented at multiple layers, primarily utilizing AWS Security Groups to enforce strict network access controls between the tiers.

| Security Group | Inbound Rules | Outbound Rules | Purpose |
| :--- | :--- | :--- | :--- |
| **ALB SG** | Allow HTTP (80) from `0.0.0.0/0` | Allow all | Permits public internet traffic to reach the Load Balancer. |
| **App SG** | Allow HTTP (80) from **ALB SG only** | Allow all | Ensures EC2 instances can only be accessed by the Load Balancer, blocking direct external access. |
| **DB SG** | Allow MySQL (3306) from **App SG only** | Allow all | Restricts database access exclusively to the application servers, preventing unauthorized connections. |

This robust 3-tier design ensures that the Evently platform is highly available, scalable to meet demand, and secure against common network-level threats.
