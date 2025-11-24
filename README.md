# 🚩 Feature Flag Manager

A comprehensive, production-ready feature flag management system built with the MERN stack, demonstrating modern software development practices including multi-tenancy, real-time updates, CI/CD, and microservice architecture.

![Feature Flag Manager](https://img.shields.io/badge/Status-Production%20Ready-green)
![MERN Stack](https://img.shields.io/badge/Stack-MERN-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)
![Docker](https://img.shields.io/badge/Docker-Ready-blue)

## 🏗️ Architecture Overview

This project demonstrates a complete SaaS feature flag management platform with:

- **Multi-tenant Architecture**: Organizations, projects, and feature flags with proper isolation
- **Real-time Updates**: WebSocket-based live synchronization across all clients
- **JWT Authentication**: Secure user authentication with refresh tokens
- **RESTful API**: Comprehensive backend API with proper validation and error handling
- **Modern Frontend**: React.js with Material-UI and Redux for state management
- **SDK Integration**: TypeScript SDK for easy client application integration
- **CI/CD Pipeline**: Automated testing, building, and deployment with GitHub Actions
- **Containerization**: Docker and Docker Compose for development and production
- **Production Ready**: Load balancing, SSL, monitoring, and security best practices

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- Docker and Docker Compose
- MongoDB (or use Docker)
- Redis (or use Docker)

### Development Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-org/feature-flag-manager.git
   cd feature-flag-manager
   ```

2. **Start with Docker (Recommended)**
   ```bash
   # Start all services
   docker-compose up -d
   
   # View logs
   docker-compose logs -f
   ```

3. **Manual Setup**
   ```bash
   # Backend
   cd backend
   npm install
   npm run dev
   
   # Frontend (new terminal)
   cd frontend
   npm install
   npm start
   
   # SDK (new terminal)
   cd sdk
   npm install
   npm run build
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - API Documentation: http://localhost:5000/api-docs

## 📚 Documentation

### Quick Links
- [🏗️ Architecture Guide](docs/ARCHITECTURE.md)
- [🔧 API Documentation](docs/API.md)
- [🚀 Deployment Guide](docs/DEPLOYMENT.md)
- [📦 SDK Documentation](sdk/README.md)
- [🧪 Testing Guide](docs/TESTING.md)
- [🔒 Security Guide](docs/SECURITY.md)

### Feature Highlights

#### 🏢 Multi-Tenant Organization Management
- Organizations with role-based access control
- Project-level isolation and permissions
- User invitation and management system

#### 🚩 Feature Flag Management
- Boolean, string, number, and JSON flag types
- Environment-specific configurations (dev, staging, prod)
- Percentage-based rollouts and user targeting
- Flag scheduling and expiration

#### ⚡ Real-Time Updates
- WebSocket connections for instant flag updates
- Live collaboration across team members
- Real-time usage analytics and monitoring

#### 🔐 Security & Authentication
- JWT-based authentication with refresh tokens
- Bcrypt password hashing
- Rate limiting and CORS protection
- Input validation and sanitization

#### 📊 Analytics & Monitoring
- Flag usage tracking and analytics
- Performance monitoring and health checks
- Error tracking and logging

## 🛠️ Technology Stack

### Backend
- **Node.js** - Server runtime
- **Express.js** - Web framework
- **MongoDB** - Primary database with Mongoose ODM
- **Redis** - Caching and session storage
- **Socket.io** - Real-time WebSocket communication
- **JWT** - Authentication tokens
- **Joi** - Request validation
- **Helmet** - Security middleware

### Frontend
- **React.js** - UI framework
- **Material-UI** - Component library
- **Redux Toolkit** - State management
- **React Router** - Client-side routing
- **Socket.io Client** - Real-time updates
- **Axios** - HTTP client
- **React Hook Form** - Form handling

### SDK
- **TypeScript** - Type-safe development
- **Rollup** - Module bundling
- **Socket.io Client** - Real-time connectivity
- **Jest** - Testing framework

### DevOps & Infrastructure
- **Docker** - Containerization
- **GitHub Actions** - CI/CD pipeline
- **Nginx** - Reverse proxy and load balancing
- **MongoDB** - Database
- **Redis** - Caching layer

## 📁 Project Structure

```
feature-flag-manager/
├── backend/                 # Express.js API server
│   ├── controllers/        # Route controllers
│   ├── middleware/         # Express middleware
│   ├── models/            # MongoDB models
│   ├── routes/            # API routes
│   ├── services/          # Business logic
│   ├── tests/             # Backend tests
│   └── server.js          # Main server file
├── frontend/               # React.js application
│   ├── public/            # Static assets
│   ├── src/               # Source code
│   │   ├── components/    # React components
│   │   ├── pages/         # Page components
│   │   ├── store/         # Redux store
│   │   ├── services/      # API services
│   │   └── utils/         # Utility functions
│   └── package.json       # Frontend dependencies
├── sdk/                    # JavaScript/TypeScript SDK
│   ├── src/               # SDK source code
│   ├── examples/          # Usage examples
│   ├── tests/             # SDK tests
│   └── README.md          # SDK documentation
├── docs/                   # Documentation
├── scripts/               # Deployment scripts
├── .github/workflows/     # CI/CD workflows
├── docker-compose.yml     # Development environment
├── docker-compose.production.yml  # Production environment
└── README.md              # This file
```

## 🎯 Key Features Demonstrated

### 1. Multi-Tenant SaaS Architecture
- Organization-based data isolation
- Role-based access control (Owner, Admin, Member)
- Scalable data model supporting thousands of organizations

### 2. Real-Time Communication
- WebSocket connections with Socket.io
- Live feature flag updates across all connected clients
- Real-time collaboration features

### 3. Modern API Design
- RESTful API with proper HTTP methods and status codes
- Comprehensive request validation with Joi
- Structured error handling and response formatting
- API versioning and documentation with Swagger

### 4. Frontend Best Practices
- Component-based architecture with React hooks
- Centralized state management with Redux Toolkit
- Material-UI for consistent design system
- Responsive design for mobile and desktop

### 5. SDK Development
- TypeScript for type safety
- Multiple distribution formats (CJS, ESM, UMD)
- Comprehensive error handling and fallback mechanisms
- Real-time synchronization with caching

### 6. DevOps Excellence
- Multi-stage CI/CD pipeline with GitHub Actions
- Automated testing and code quality checks
- Docker containerization for all environments
- Security scanning and vulnerability assessment

## 🧪 Testing

The project includes comprehensive testing at all levels:

```bash
# Run all tests
npm run test:all

# Backend tests
cd backend && npm test

# Frontend tests
cd frontend && npm test

# SDK tests
cd sdk && npm test

# Integration tests
npm run test:integration
```

## 🚀 Deployment

### Development
```bash
docker-compose up -d
```

### Staging
```bash
./scripts/deploy.sh staging
```

### Production
```bash
./scripts/deploy.sh production v1.0.0
```

See [Deployment Guide](docs/DEPLOYMENT.md) for detailed instructions.

## 🔒 Security

Security features implemented:
- JWT authentication with refresh tokens
- Password hashing with bcrypt
- Rate limiting and DDoS protection
- CORS configuration
- Input validation and sanitization
- Security headers with Helmet
- SSL/TLS encryption in production

See [Security Guide](docs/SECURITY.md) for details.

## 📊 Monitoring & Analytics

- Health check endpoints for all services
- Application performance monitoring
- Error tracking and logging
- Real-time metrics dashboard
- Database performance monitoring

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

See [Contributing Guide](docs/CONTRIBUTING.md) for detailed guidelines.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

This project demonstrates modern full-stack development practices and serves as a comprehensive example of:
- MERN stack application development
- Multi-tenant SaaS architecture
- Real-time web applications
- CI/CD pipeline implementation
- SDK development and distribution
- Production deployment strategies

## 📞 Support

- 📧 Email: support@featureflagmanager.com
- 📝 Issues: [GitHub Issues](https://github.com/your-org/feature-flag-manager/issues)
- 💬 Discussions: [GitHub Discussions](https://github.com/your-org/feature-flag-manager/discussions)

---

Built with ❤️ by the Feature Flag Manager team