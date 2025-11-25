const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');
const swaggerUi = require('swagger-ui-express');

// OpenAPI spec for interactive testing in browser (expanded)
const swaggerDocument = {
	openapi: '3.0.0',
	info: { title: 'Backend API', version: '1.0.0' },
	servers: [{ url: process.env.SERVER_URL || 'http://localhost:5000' }],
	components: {
		securitySchemes: {
			bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
		},
		schemas: {
			AuthRequest: {
				type: 'object',
				required: ['name', 'email', 'password'],
				properties: {
					name: { type: 'string' },
					email: { type: 'string', format: 'email' },
					password: { type: 'string', format: 'password' }
				}
			},
			LoginRequest: {
				type: 'object',
				required: ['email', 'password'],
				properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } }
			},
					PreInterviewRequest: {
						type: 'object',
						// userId will be taken from the authenticated token; do not include it in the request body
						required: ['desiredRole', 'experienceLevel'],
						properties: {
							desiredRole: { type: 'string' },
							industry: { type: 'string' },
							educationLevel: { type: 'string' },
							experienceLevel: { type: 'string' }
						}
					}
		}
	},
	paths: {
		'/api/auth/register': {
			post: {
				summary: 'Register a new user',
				requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthRequest' } } } },
				responses: { '201': { description: 'Created' } }
			}
		},
		'/api/auth/login': {
			post: {
				summary: 'Login user',
				requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } } },
				responses: { '200': { description: 'OK' } }
			}
		},
		'/api/interview/setup': {
			post: {
				summary: 'Create pre-interview setup',
				security: [{ bearerAuth: [] }],
				requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/PreInterviewRequest' } } } },
				responses: { '201': { description: 'Created' } }
			},
			get: {
				summary: 'List user setups',
				security: [{ bearerAuth: [] }],
				parameters: [
					{ name: 'userId', in: 'query', required: true, schema: { type: 'string' } },
					{ name: 'latest', in: 'query', required: false, schema: { type: 'boolean' } }
				],
				responses: { '200': { description: 'OK' } }
			}
		},
			'/api/interview/generate-questions': {
				post: {
					summary: 'Generate interview questions using AI (uses latest setup if body omitted)',
					security: [{ bearerAuth: [] }],
					requestBody: {
						required: false,
						content: {
							'application/json': {
								schema: {
									type: 'object',
									properties: {
										desiredRole: { type: 'string' },
										industry: { type: 'string' },
										educationLevel: { type: 'string' },
										experienceLevel: { type: 'string' },
										count: { type: 'number' }
									}
								}
							}
						}
					},
					responses: { '200': { description: 'OK' } }
				}
			},
		'/api/interview/setup/{id}': {
			delete: {
				summary: 'Delete a setup by id',
				security: [{ bearerAuth: [] }],
				parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
				responses: { '200': { description: 'Deleted' }, '404': { description: 'Not found' } }
			}
		}
	}
};

const app = express();

app.use(express.json());
app.use(cors());

// Root route: simple HTML listing of available APIs for browser users
app.get('/', (req, res) => {
	res.send(`
		<html>
			<head><title>API Index</title></head>
			<body>
				<h1>Backend API</h1>
				<ul>
					<li><a href="/api">/api (JSON index)</a></li>
					<li><a href="/api/auth/register">POST /api/auth/register</a></li>
					<li><a href="/api/auth/login">POST /api/auth/login</a></li>
					<li><a href="/api/interview/setup">POST /api/interview/setup</a> (create)</li>
					<li><a href="/api/interview/setup?userId=YOUR_USER_ID&latest=true">GET /api/interview/setup</a> (list/latest)</li>
				</ul>
				<p>Use a REST client (Postman / curl) for POST requests.</p>
			</body>
		</html>
	`);
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/interview', interviewRoutes);

// Swagger UI - interactive API docs
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// 404 and error handlers
app.use(notFound);
app.use(errorHandler);

module.exports = app;
