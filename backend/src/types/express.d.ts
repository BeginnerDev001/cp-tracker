// Why this file exists:
// By default, Express's Request interface does not contain a 'user' property.
// In our authentication middleware, we will verify the user's JWT and attach their
// decoded information (specifically the user's database ID) to the request object.
// This declaration file merges our custom definition into Express's global Request interface,
// ensuring typescript compiles without complaining when we access 'req.user'.

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
      };
    }
  }
}

// We export an empty object to convert this file into a module,
// ensuring the compiler picks it up correctly under include boundaries.
export {};
