# Color By Number App

## Overview

This is a web application that converts uploaded images into SVG-based color-by-number outlines. Users can upload an image, configure processing parameters (color count and difficulty), and interact with the generated SVG by clicking regions to color them in. The application features a modern UI built with React and shadcn/ui components, with real-time progress tracking and multiple export options.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: React hooks with custom localStorage persistence for colored regions
- **UI Components**: shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with CSS custom properties for theming
- **Theme System**: next-themes for dark/light mode support

### Backend Architecture  
- **Server**: Express.js with TypeScript running on Node.js
- **File Upload**: Multer middleware for handling image uploads with memory storage
- **Image Processing**: Sharp library for server-side image optimization and resizing
- **Development**: Custom Vite integration for hot module replacement in development

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM for schema management
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **Client Storage**: Browser localStorage for persisting user progress and colored regions
- **Memory Storage**: In-memory storage class for development/testing

### Authentication and Authorization
- **Session Management**: PostgreSQL-backed sessions using connect-pg-simple
- **User Schema**: Basic username/password authentication system defined in Drizzle schema
- **Storage Interface**: Abstracted storage interface allowing for different implementations

### Image Processing Pipeline
- **Client-Side Processing**: Custom image processing classes for color quantization and SVG generation
- **Color Quantization**: K-means clustering algorithm for reducing image colors
- **SVG Generation**: Converts processed images into interactive SVG paths with region mapping
- **Canvas Interaction**: Custom pan/zoom controls with touch/mouse support

### Component Architecture
- **File Upload**: Drag-and-drop interface with file validation
- **Control Panel**: Settings for color count, difficulty, and processing options
- **SVG Canvas**: Interactive canvas with zoom, pan, and region coloring capabilities
- **Color Palette**: Visual color selection with progress tracking per color
- **Export System**: Multiple export formats (colored, outline, timelapse)

## External Dependencies

### UI and Styling
- **@radix-ui/***: Comprehensive set of UI primitives for accessible components
- **tailwindcss**: Utility-first CSS framework for styling
- **class-variance-authority**: Type-safe variant API for component styling
- **next-themes**: Theme management system

### Data Management
- **@tanstack/react-query**: Server state management and data fetching
- **drizzle-orm**: Type-safe ORM for database operations
- **drizzle-kit**: Database migration and schema management tool
- **@neondatabase/serverless**: Serverless PostgreSQL database connector

### Image Processing
- **sharp**: High-performance image processing library for Node.js
- **multer**: Middleware for handling multipart/form-data file uploads

### Development Tools
- **vite**: Modern build tool and development server
- **@replit/vite-plugin-runtime-error-modal**: Development error overlay
- **typescript**: Static type checking
- **wouter**: Minimalist routing library

### Form and Validation
- **react-hook-form**: Performant forms with minimal re-renders
- **@hookform/resolvers**: Validation resolvers for react-hook-form
- **zod**: Schema validation library
- **drizzle-zod**: Integration between Drizzle ORM and Zod validation

### Utilities
- **date-fns**: Date manipulation and formatting
- **clsx**: Utility for constructing className strings
- **nanoid**: URL-safe unique string ID generator
- **cmdk**: Command palette component