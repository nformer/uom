# B2B SaaS Operations Platform Prototype

## Overview
This project is a multi-tenant B2B SaaS operations platform prototype designed to streamline business operations for service-based businesses. It aims to provide a unified system for managing offerings, commerce, customer relationships, classes, and user administration. The platform focuses on delivering core functionalities across several key areas:

- **Unified Offering Model**: Centralized management of services and products with versioning and publishing workflows.
- **Baseline Commerce and POS**: Integrated point-of-sale system supporting memberships, credit packages, and financial closeout processes.
- **Member Experience + Basic CRM**: Tools for lead management, consent tracking, booking management, and a self-service member portal.
- **Lessons + Classes Excellence**: Comprehensive scheduling, roster management, waitlist functionality, and a policy engine for classes and appointments.
- **Robust User Management & Identity**: Features for staff directories, role-based access control (RBAC) with multi-tenant hierarchy, and secure access administration.
- **Evidence-Grade Audit Logging**: An append-only audit trail ensuring data integrity and traceability.
- **UCE-lite Charge Engine**: A flexible engine for quoting, committing, adjusting, and refunding financial transactions.

The business vision is to empower B2B service providers with a scalable and robust platform that simplifies complex operational workflows, enhances customer engagement, and provides clear financial oversight. The platform's market potential lies in its ability to serve a wide range of businesses, from fitness studios to educational institutions, by offering a highly configurable and integrated solution.

## User Preferences
I prefer clear and concise communication. When making changes, please explain the reasoning and the impact on the system. I value iterative development, so feel free to propose changes in smaller, manageable steps. Before implementing significant architectural changes or adding new external dependencies, please ask for approval. I do not want any changes to the `server/db.ts` file without explicit instruction.

## System Architecture

### UI/UX Decisions
The frontend is built with React and Vite. UI components are structured for reusability, including a sidebar for navigation and a theme toggle for user preference. Pages are designed to present information clearly, such as the kanban-style view for lead management and status badges for offerings. The member portal provides a self-service experience with clear navigation for bookings, receipts, and account information.

### Technical Implementations
The backend is an Express application, leveraging Drizzle ORM with PostgreSQL for database interactions. A shared `schema.ts` file defines both the Drizzle schema and Zod validation for data consistency across the frontend and backend. Key design decisions include:
- **OfferingVersion Immutability**: Published offerings are versioned and immutable to ensure "as-sold" tracking and auditability.
- **Multi-tenancy**: All records are associated with a `tenant_id` to enforce strict data isolation.
- **Finance-safe Hierarchy**: A structured hierarchy (Company → Business Entity → Location) supports complex financial reporting.
- **Role-Based Access Control (RBAC)**: Defined roles (company_admin, location_manager, finance_admin, front_desk, auditor) with scopes, although runtime enforcement is out of scope for the prototype.
- **Append-only Audit Log**: Ensures all significant events are recorded without modification.
- **Idempotent Charge Commits**: Prevents duplicate charges and ensures transactional integrity.
- **Credit Redemption Linkage**: Detailed tracking of credit redemptions tied to specific line items and offering versions for full auditability.
- **Membership Status Lifecycle**: Managed with Zod validation for status and reason codes, including timestamps for lifecycle events.
- **Payment Tokenization**: Only payment tokens are stored, adhering to PCI compliance by avoiding raw card data storage.
- **Policy Engine**: A flexible model for defining and applying rules (e.g., cancellation policies) with a clear precedence model (org → site → template → offering → admin exception) and economic outcomes processed via the UCE.
- **Session Instance Materialization**: Class sessions are dynamically generated from recurring schedules, including capacity enforcement.

### Feature Specifications
- **Unified Offering Model**: Supports 7 offering types (membership, class, appointment, rental, retail, gift_card, package) with draft, publish, and versioning states. Pre-publish validation ensures data completeness.
- **Commerce**: Includes a POS catalog with channel/location visibility, a shopping cart, and a checkout flow supporting quotes, commits, adjustments, and refunds. Integrates with memberships and credit packs.
- **CRM**: Features lead management with a defined workflow (new, contacted, qualified, converted, lost), lead task management, and consent tracking for communication preferences.
- **Member Experience**: A self-service portal for members to view bookings, receipts, and account information, including booking cancellation with policy transparency. Supports guardian/dependent delegations.
- **Classes & Lessons**: Comprehensive scheduling for recurring classes, materialization of session instances, attendance tracking (check-in/no-show), and waitlist management.
- **User Management**: Staff invitations, role assignments with audit trails, and access review capabilities.

## External Dependencies
- **PostgreSQL**: Primary relational database for all application data.
- **Drizzle ORM**: Object-Relational Mapper used for interacting with the PostgreSQL database.
- **Express.js**: Node.js web application framework used for the backend API.
- **React**: JavaScript library for building the user interface.
- **Vite**: Frontend build tool for the React application.
- **Zod**: TypeScript-first schema declaration and validation library used for data validation across the stack.