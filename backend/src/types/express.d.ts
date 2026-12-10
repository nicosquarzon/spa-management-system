declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: number;
        groupName: string;
        personId: number | null;
        personType: string | null;
      };
    }
  }
}

export {};
