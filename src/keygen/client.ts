import config from "@/keygen/config"

import { APIResponse, APIError } from "@/types/api"

async function resolveFetch(): Promise<typeof fetch> {
  if (!config.isDemo) return fetch

  const demo = await import("@/demo")
  return demo.fetchMock
}

export class Client {
  private host = `https://${config.host}`

  private rootToken?: string | null
  private rootEnvironment?: string | null
  private activeEnvironmentToken?: string | null
  private activeEnvironment?: string | null
  private user?: string | null
  private account?: string | null
  private tokenId?: string | null
  private sessionId?: string | null

  constructor(token?: string | null, activeEnvironment?: string | null) {
    this.rootToken = token ?? null
    this.activeEnvironment = activeEnvironment ?? null
  }

  public setRootToken(token: string | null) {
    this.rootToken = token
  }

  public setRootEnvironment(alias: string | null) {
    this.rootEnvironment = alias
  }

  public setActiveEnvironmentToken(token: string | null) {
    this.activeEnvironmentToken = token
  }

  public setActiveEnvironment(code: string | null) {
    this.activeEnvironment = code
  }

  public setUser(id: string | null) {
    this.user = id
  }

  public setAccount(id: string | null) {
    this.account = id
  }

  public setTokenId(id: string | null) {
    this.tokenId = id
  }

  public setSessionId(id: string | null) {
    this.sessionId = id
  }

  public get currentUser(): string | null | undefined {
    return this.user
  }

  public get currentAccount(): string | null | undefined {
    return this.account
  }

  public get currentTokenId(): string | null | undefined {
    return this.tokenId
  }

  public get currentSessionId(): string | null | undefined {
    return this.sessionId
  }

  public get currentRootEnvironment(): string | null {
    return this.rootEnvironment ?? null
  }

  private get requestToken(): string | null | undefined {
    return this.activeEnvironmentToken ?? this.rootToken
  }

  private isRootContext(root?: boolean): boolean {
    return !!root || this.rootEnvironment != null
  }

  private credentials(options: {
    root?: boolean
    environment?: string | null
    environmentToken?: string | null
  }): { environment?: string | null; token?: string | null } {
    if (this.isRootContext(options.root)) {
      return { environment: this.rootEnvironment, token: this.rootToken }
    }

    // override to target an environment other than the active one
    // e.g. creating an environment token from the global context
    return {
      environment:
        options.environment !== undefined
          ? options.environment
          : this.activeEnvironment,
      token:
        options.environmentToken !== undefined
          ? options.environmentToken
          : this.requestToken,
    }
  }

  async request<T = unknown>(
    endpoint: string,
    options: RequestInit & {
      root?: boolean
      signal?: AbortSignal
      prefix?: string
      environment?: string | null
      environmentToken?: string | null
    } = {},
  ): Promise<APIResponse<T>> {
    const { environment: envHeader, token: authToken } =
      this.credentials(options)

    const defaultHeaders = {
      Accept: "application/vnd.api+json",
      "Content-Type": "application/vnd.api+json",
      "Keygen-Version": config.version,
      ...(config.isTokenAuthenticated && authToken
        ? { Authorization: `Bearer ${authToken}` }
        : {}),
      ...(envHeader ? { "Keygen-Environment": envHeader } : {}),
    }

    const headers = {
      ...defaultHeaders,
      ...options.headers,
    }

    const { root, prefix, environment, environmentToken, ...fetchOptions } =
      options
    void environment
    void environmentToken

    const request = await resolveFetch()
    const response = await request(
      `${this.host}/${prefix ?? "v1"}${endpoint}`,
      {
        ...fetchOptions,
        headers,
        ...(config.isSessionAuthenticated ? { credentials: "include" } : {}),
      },
    )

    const sessionId = response.headers.get("Keygen-Session")
    if (sessionId && this.isRootContext(root)) {
      this.sessionId = sessionId
    }

    const data = (await response.json().catch(() => ({}))) as APIResponse<T>

    if (response.status === 401 && "errors" in data) {
      const code = data.errors?.[0]?.code
      if (
        code === "SESSION_INVALID" ||
        code === "SESSION_EXPIRED" ||
        code === "TOKEN_INVALID" ||
        code === "TOKEN_EXPIRED" ||
        (code === "TOKEN_MISSING" && this.user != null)
      ) {
        window.dispatchEvent(new CustomEvent("keygen:session-expired"))
      }
    }

    // Server error, i.e. "PASSWORD_REQUIRED"
    if ("errors" in data) {
      return data
    }

    // Fallback for unexpected errors
    if (!response.ok) {
      return {
        errors: [
          new APIError({
            title: "Request Error",
            detail: `Request failed: ${response.status}`,
            code: "CLIENT_ERROR",
          }),
        ],
      }
    }

    // Success
    return data
  }
}

const client = new Client()

export default client
