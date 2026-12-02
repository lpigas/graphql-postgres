import Fastify from "fastify";
import mercurius from "mercurius";
import { GraphQLError } from "graphql";
import { schemas } from "./shema.js";
import { createResolvers } from "./resolvers/index.js";
import type { Db } from "./store.js";

export async function createApp(db: Db, logger = false) {
  const app = Fastify({ logger });
  await app.register(mercurius, {
    schema: schemas,
    resolvers: createResolvers(db),
    graphiql: true,
    errorFormatter: (execution, context) => {
      const formatted = mercurius.defaultErrorFormatter(execution, context);
      return {
        ...formatted,
        response: {
          ...formatted.response,
          errors: execution.errors.map(error =>
            !error.path || error.originalError instanceof GraphQLError
              ? error.toJSON()
              : { message: "Internal server error", path: error.path, extensions: { code: "INTERNAL_SERVER_ERROR", status: 500 } },
          ),
        },
      };
    },
  });
  return app;
}
