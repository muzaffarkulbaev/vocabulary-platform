const jsonEnvelope = {
  type: 'object',
  properties: {
    data: {},
    meta: { type: 'object' }
  }
};

const errorEnvelope = {
  type: 'object',
  required: ['error'],
  properties: {
    error: {
      type: 'object',
      required: ['code', 'message', 'details', 'requestId'],
      properties: {
        code: { type: 'string' },
        message: { type: 'string' },
        details: { type: 'object' },
        requestId: { type: 'string', format: 'uuid' }
      }
    }
  }
};

const secured = [{ bearerAuth: [] }];

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Vocabulary Platform API',
    version: '1.0.0'
  },
  servers: [{ url: 'http://localhost:3000' }],
  tags: [
    { name: 'Auth' },
    { name: 'Languages' },
    { name: 'Workspaces' },
    { name: 'Vocabulary' },
    { name: 'Catalog' },
    { name: 'Training' },
    { name: 'Games' },
    { name: 'Reviews' },
    { name: 'Statistics' },
    { name: 'Admin' },
    { name: 'Health' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      refreshCookie: { type: 'apiKey', in: 'cookie', name: 'refreshToken' }
    },
    schemas: {
      Envelope: jsonEnvelope,
      Error: errorEnvelope,
      PublicUser: {
        type: 'object',
        required: ['id', 'fullName', 'email', 'status', 'timezone', 'createdAt', 'updatedAt'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          fullName: { type: 'string' },
          email: { type: 'string', format: 'email' },
          status: { type: 'string', enum: ['ACTIVE', 'BLOCKED', 'DELETED'] },
          timezone: { type: 'string' },
          permissions: {
            type: 'array',
            items: { type: 'string' },
            description:
              'Permission codes available to the authenticated user when returned by auth endpoints.'
          },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      AuthEnvelope: {
        type: 'object',
        required: ['data', 'meta'],
        properties: {
          data: {
            type: 'object',
            required: ['user', 'accessToken', 'accessTokenExpiresAt'],
            properties: {
              user: { $ref: '#/components/schemas/PublicUser' },
              accessToken: { type: 'string' },
              accessTokenExpiresAt: { type: 'string', format: 'date-time' }
            }
          },
          meta: { type: 'object' }
        }
      },
      RegistrationOtpEnvelope: {
        type: 'object',
        required: ['data', 'meta'],
        properties: {
          data: {
            type: 'object',
            required: ['message', 'expiresInSeconds', 'resendAvailableInSeconds'],
            properties: {
              message: {
                type: 'string',
                example: 'If the address can be registered, a verification code has been sent.'
              },
              expiresInSeconds: { type: 'integer', example: 600 },
              resendAvailableInSeconds: { type: 'integer', example: 60 }
            }
          },
          meta: { type: 'object' }
        }
      },
      RegisterRequest: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', example: 'Alex Ivanov' },
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 8 },
          timezone: { type: 'string', default: 'UTC' }
        }
      },
      RegisterVerifyRequest: {
        type: 'object',
        required: ['email', 'code'],
        properties: {
          email: { type: 'string', format: 'email', example: 'alex@example.com' },
          code: { type: 'string', pattern: '^[0-9]{6}$', example: '123456' }
        }
      },
      RegisterResendOtpRequest: {
        type: 'object',
        required: ['email'],
        properties: {
          email: { type: 'string', format: 'email', example: 'alex@example.com' }
        }
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 8 }
        }
      },
      WorkspaceRequest: {
        type: 'object',
        required: ['learningLanguageCode', 'baseLanguageCode'],
        properties: {
          learningLanguageCode: { type: 'string' },
          baseLanguageCode: { type: 'string' },
          name: { type: 'string' },
          isDefault: { type: 'boolean' }
        }
      },
      WordRequest: {
        type: 'object',
        required: ['term', 'baseMeaning'],
        properties: {
          term: { type: 'string' },
          baseMeaning: { type: 'string' },
          targetDefinition: { type: 'string' },
          exampleTarget: { type: 'string' },
          exampleBase: { type: 'string' },
          partOfSpeech: { type: 'string' },
          pronunciation: { type: 'string' },
          notes: { type: 'string' },
          metadata: { type: 'object', additionalProperties: true },
          topicId: { type: ['string', 'null'], format: 'uuid' }
        }
      },
      TrainingSessionRequest: {
        type: 'object',
        required: ['count', 'source'],
        properties: {
          count: { type: 'integer', minimum: 10, maximum: 30 },
          source: { type: 'string', enum: ['USER', 'GLOBAL', 'MIXED'] },
          topicIds: { type: 'array', items: { type: 'string', format: 'uuid' } }
        }
      },
      ReviewRatingRequest: {
        type: 'object',
        required: ['rating'],
        properties: { rating: { type: 'string', enum: ['AGAIN', 'HARD', 'GOOD', 'EASY'] } }
      }
    },
    responses: {
      Error: {
        description: 'Error response',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } }
      }
    }
  },
  paths: {
    '/health/live': {
      get: { tags: ['Health'], summary: 'Liveness check', responses: successResponses() }
    },
    '/health/ready': {
      get: {
        tags: ['Health'],
        summary: 'PostgreSQL readiness check',
        responses: successResponses()
      }
    },
    '/api/v1/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Create an account directly or start email verification when enabled',
        requestBody: body('#/components/schemas/RegisterRequest'),
        responses: registrationResponses()
      }
    },
    '/api/v1/auth/register/verify': {
      post: {
        tags: ['Auth'],
        summary: 'Verify registration OTP and create account',
        requestBody: body('#/components/schemas/RegisterVerifyRequest'),
        responses: authResponses(201)
      }
    },
    '/api/v1/auth/register/resend-otp': {
      post: {
        tags: ['Auth'],
        summary: 'Resend registration verification code',
        requestBody: body('#/components/schemas/RegisterResendOtpRequest'),
        responses: registrationOtpResponses()
      }
    },
    '/api/v1/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login',
        requestBody: body('#/components/schemas/LoginRequest'),
        responses: authResponses()
      }
    },
    '/api/v1/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate refresh token',
        security: [{ refreshCookie: [] }],
        responses: authResponses()
      }
    },
    '/api/v1/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Logout current refresh session',
        responses: { 204: { description: 'No content' } }
      }
    },
    '/api/v1/auth/logout-all': {
      post: {
        tags: ['Auth'],
        summary: 'Logout all refresh sessions',
        security: secured,
        responses: { 204: { description: 'No content' } }
      }
    },
    '/api/v1/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Current user',
        security: secured,
        responses: successResponses()
      }
    },
    '/api/v1/languages': {
      get: { tags: ['Languages'], security: secured, responses: successResponses() }
    },
    '/api/v1/workspaces': {
      get: { tags: ['Workspaces'], security: secured, responses: successResponses() },
      post: {
        tags: ['Workspaces'],
        security: secured,
        requestBody: body('#/components/schemas/WorkspaceRequest'),
        responses: successResponses(201)
      }
    },
    '/api/v1/workspaces/{workspaceId}': pathItem(['Workspaces'], ['get', 'patch', 'delete']),
    '/api/v1/workspaces/{workspaceId}/default': pathItem(['Workspaces'], ['post']),
    '/api/v1/workspaces/{workspaceId}/words': {
      get: {
        tags: ['Vocabulary'],
        security: secured,
        parameters: paginationParams(),
        responses: successResponses()
      },
      post: {
        tags: ['Vocabulary'],
        security: secured,
        requestBody: body('#/components/schemas/WordRequest'),
        responses: successResponses(201)
      }
    },
    '/api/v1/workspaces/{workspaceId}/words/{wordId}': pathItem(
      ['Vocabulary'],
      ['get', 'patch', 'delete']
    ),
    '/api/v1/workspaces/{workspaceId}/catalog/topics': pathItem(['Catalog'], ['get']),
    '/api/v1/workspaces/{workspaceId}/catalog/words': {
      get: {
        tags: ['Catalog'],
        security: secured,
        parameters: paginationParams(),
        responses: successResponses()
      }
    },
    '/api/v1/workspaces/{workspaceId}/catalog/words/{wordId}': pathItem(['Catalog'], ['get']),
    '/api/v1/workspaces/{workspaceId}/training-sessions': {
      post: {
        tags: ['Training'],
        security: secured,
        requestBody: body('#/components/schemas/TrainingSessionRequest'),
        responses: successResponses(201)
      }
    },
    '/api/v1/workspaces/{workspaceId}/training-sessions/{sessionId}': pathItem(
      ['Training'],
      ['get']
    ),
    '/api/v1/workspaces/{workspaceId}/training-sessions/{sessionId}/complete': pathItem(
      ['Training'],
      ['post']
    ),
    '/api/v1/workspaces/{workspaceId}/training-sessions/{sessionId}/games/{gameType}/start':
      pathItem(['Games'], ['post']),
    '/api/v1/workspaces/{workspaceId}/game-rounds/{roundId}': pathItem(['Games'], ['get']),
    '/api/v1/workspaces/{workspaceId}/game-rounds/{roundId}/answer': pathItem(['Games'], ['post']),
    '/api/v1/workspaces/{workspaceId}/game-rounds/{roundId}/complete': pathItem(
      ['Games'],
      ['post']
    ),
    '/api/v1/workspaces/{workspaceId}/reviews/due': {
      get: {
        tags: ['Reviews'],
        security: secured,
        parameters: paginationParams(),
        responses: successResponses()
      }
    },
    '/api/v1/workspaces/{workspaceId}/reviews/{wordId}/rate': {
      post: {
        tags: ['Reviews'],
        security: secured,
        requestBody: body('#/components/schemas/ReviewRatingRequest'),
        responses: successResponses()
      }
    },
    '/api/v1/workspaces/{workspaceId}/statistics/overview': pathItem(['Statistics'], ['get']),
    '/api/v1/workspaces/{workspaceId}/statistics/daily': pathItem(['Statistics'], ['get']),
    '/api/v1/workspaces/{workspaceId}/statistics/games': pathItem(['Statistics'], ['get']),
    '/api/v1/statistics/summary': {
      get: { tags: ['Statistics'], security: secured, responses: successResponses() }
    },
    '/api/v1/admin/users': {
      get: {
        tags: ['Admin'],
        security: secured,
        parameters: paginationParams(),
        responses: successResponses()
      }
    },
    '/api/v1/admin/users/{userId}': pathItem(['Admin'], ['get']),
    '/api/v1/admin/users/{userId}/workspaces': pathItem(['Admin'], ['get']),
    '/api/v1/admin/users/{userId}/workspaces/{workspaceId}/words': {
      get: {
        tags: ['Admin'],
        security: secured,
        parameters: paginationParams(),
        responses: successResponses()
      }
    }
  }
} as const;

function body(ref: string) {
  return {
    required: true,
    content: { 'application/json': { schema: { $ref: ref } } }
  };
}

function successResponses(status = 200) {
  return {
    [status]: {
      description: 'Success',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Envelope' } } }
    },
    400: { $ref: '#/components/responses/Error' },
    401: { $ref: '#/components/responses/Error' },
    403: { $ref: '#/components/responses/Error' },
    404: { $ref: '#/components/responses/Error' },
    409: { $ref: '#/components/responses/Error' },
    422: { $ref: '#/components/responses/Error' },
    429: { $ref: '#/components/responses/Error' },
    500: { $ref: '#/components/responses/Error' }
  };
}

function authResponses(status = 200) {
  return {
    ...successResponses(status),
    [status]: {
      description: 'Success',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthEnvelope' } } }
    }
  };
}

function registrationOtpResponses() {
  return {
    ...successResponses(202),
    202: {
      description: 'Verification code accepted for delivery when registration can continue',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/RegistrationOtpEnvelope' }
        }
      }
    }
  };
}

function registrationResponses() {
  return {
    ...registrationOtpResponses(),
    201: {
      description: 'Account created and authenticated when email verification is disabled',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthEnvelope' } } }
    }
  };
}

function pathItem(tags: string[], methods: Array<'get' | 'post' | 'patch' | 'delete'>) {
  return Object.fromEntries(
    methods.map((method) => [
      method,
      {
        tags,
        security: secured,
        parameters: pathParams(),
        responses:
          method === 'delete'
            ? { 204: { description: 'No content' } }
            : successResponses(method === 'post' ? 201 : 200)
      }
    ])
  );
}

function pathParams() {
  return [
    {
      name: 'workspaceId',
      in: 'path',
      required: false,
      schema: { type: 'string', format: 'uuid' }
    },
    { name: 'wordId', in: 'path', required: false, schema: { type: 'string', format: 'uuid' } },
    { name: 'sessionId', in: 'path', required: false, schema: { type: 'string', format: 'uuid' } },
    { name: 'roundId', in: 'path', required: false, schema: { type: 'string', format: 'uuid' } },
    { name: 'userId', in: 'path', required: false, schema: { type: 'string', format: 'uuid' } },
    {
      name: 'gameType',
      in: 'path',
      required: false,
      schema: { type: 'string', enum: ['FLASHCARDS', 'MEMORY', 'QUIZ', 'MATCHING'] }
    }
  ];
}

function paginationParams() {
  return [
    ...pathParams(),
    {
      name: 'limit',
      in: 'query',
      schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 }
    },
    { name: 'offset', in: 'query', schema: { type: 'integer', minimum: 0, default: 0 } }
  ];
}
