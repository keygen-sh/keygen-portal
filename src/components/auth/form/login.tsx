import { useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useNavigate, useSearch, Link } from "@tanstack/react-router"

import { Globe, GlobeLock, Undo2 } from "lucide-react"

import { Button } from "@/components/ui/button"

import * as keygen from "@/keygen"

import * as Schemas from "@/schemas"

import {
  AuthErrorCode,
  OtpMethod,
  OtpMethodInvalidMessages,
  OtpMethodToggleLabels,
  type AuthData,
} from "@/types/auth"

import { useSlide } from "@/hooks/use-slide"
import { useMobile } from "@/hooks/use-mobile"
import { useSession } from "@/hooks/use-session"

import { cn } from "@/lib/utils"
import { toast } from "@/lib/toast"
import { truncator } from "@/lib/truncate"
import { redirectTarget, setPendingRedirect } from "@/lib/auth"
import { getRecentAccounts } from "@/lib/accounts"

import * as Auth from "@/components/auth"
import * as Forms from "@/components/forms"
import * as Motion from "@/components/motion"
import * as Loading from "@/components/loading"
import BackButton from "@/components/back-button"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip"
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover"

type Step = "email" | "password" | "verify" | "sso"

const STEP_ORDER: readonly Step[] = ["email", "password", "verify", "sso"]

const truncate = truncator("middle", { maxLength: 24 })
const truncateAccount = truncator("middle", { maxLength: 18 })

export default function LoginForm() {
  const navigate = useNavigate()
  const session = useSession()

  const {
    email: emailFromParams,
    redirect,
    env,
  } = useSearch({
    from: "/$accountId/auth/login",
  })

  const [step, direction, setStep] = useSlide<Step>(STEP_ORDER, "email")

  const [email, setEmail] = useState(emailFromParams ?? "")
  const [password, setPassword] = useState("")
  const [remember, setRemember] = useState(false)
  const [ssoRedirectUrl, setSsoRedirectUrl] = useState<string | null>(null)

  async function onSubmit(data: AuthData, remember: boolean) {
    const { userId, accountId } = await keygen.login(data, {
      remember,
      environment: env,
    })

    session.setUser(userId)

    if (redirect) {
      void navigate(redirectTarget(redirect))
      return
    }

    void navigate({
      to: "/$accountId/app",
      params: { accountId },
    })
  }

  return (
    <Motion.Slide direction={direction} className="flex w-full justify-center">
      {step === "password" ? (
        <PasswordStep
          key="password"
          email={email}
          onOtpRequired={(value, rememberValue) => {
            setPassword(value)
            setRemember(rememberValue)
            setStep("verify")
          }}
          onAuthenticated={onSubmit}
          onBack={() => setStep("email")}
        />
      ) : step === "verify" ? (
        <VerifyStep
          key="verify"
          email={email}
          password={password}
          remember={remember}
          onAuthenticated={onSubmit}
          onPasswordInvalid={() => setStep("password")}
          onBack={() => setStep("email")}
        />
      ) : step === "sso" ? (
        <SsoStep
          key="sso"
          redirectUrl={ssoRedirectUrl}
          onCancel={() => {
            setSsoRedirectUrl(null)
            setStep("email")
          }}
        />
      ) : (
        <EmailStep
          key="email"
          email={email}
          onPasswordRequired={(value) => {
            setEmail(value)
            setStep("password")
          }}
          onSsoRequired={(value, url) => {
            setEmail(value)
            setSsoRedirectUrl(url)
            setStep("sso")
          }}
          onBack={() => navigate({ to: "/auth", search: { redirect, env } })}
        />
      )}
    </Motion.Slide>
  )
}

function EmailStep({
  email,
  onPasswordRequired,
  onSsoRequired,
  onBack,
}: {
  email: string
  onPasswordRequired: (email: string) => void
  onSsoRequired: (email: string, redirectUrl: string) => void
  onBack: () => void
}) {
  const isMobile = useMobile()
  const { redirect, env } = useSearch({ from: "/$accountId/auth/login" })
  const [environmentOpen, setEnvironmentOpen] = useState(false)
  const accountLabel = useMemo(() => {
    const id = keygen.config.id
    const recent = getRecentAccounts().find(
      (account) => account.id === id || account.slug === id,
    )

    return truncateAccount(recent?.name || id)
  }, [])

  const form = useForm<Schemas.Auth.LoginValues>({
    resolver: zodResolver(Schemas.Auth.LoginSchema),
    mode: "onChange",
    defaultValues: { email },
  })

  async function onSubmit({ email }: Schemas.Auth.LoginValues) {
    try {
      const { errors } = await keygen.authenticate({ email, environment: env })

      if (!errors?.length) {
        throw new Error("Service is unavailable.")
      }

      const err = errors[0] as {
        code: AuthErrorCode
        detail?: string
        links?: { redirect?: string | null }
      }

      switch (err.code) {
        case AuthErrorCode.PasswordRequired:
          onPasswordRequired(email)
          break
        case AuthErrorCode.SsoRequired:
          if (err.links?.redirect) {
            onSsoRequired(email, err.links.redirect)
          } else {
            toast({
              message: "Single sign-on is unavailable.",
              variant: "error",
            })
          }
          break
        case AuthErrorCode.EmailInvalid:
          form.setError("email", {
            type: "manual",
            message: "Invalid email. Please try again.",
          })
          break
        case AuthErrorCode.PasswordNotSupported:
          form.setError("email", {
            type: "manual",
            message: "Password sign in is unavailable for this user.",
          })
          break
        case AuthErrorCode.NotFound:
          toast({
            message: "Account not found.",
            variant: "error",
          })
          break
        case AuthErrorCode.EnvironmentInvalid:
          toast({
            message: "Environment not found.",
            variant: "error",
          })
          break
        case AuthErrorCode.EnvironmentNotSupported:
          toast({
            message: "Environments are unavailable.",
            variant: "error",
          })
          break
        case AuthErrorCode.SsoNotSupported:
        case AuthErrorCode.SsoAccountNotFound:
        case AuthErrorCode.SsoUserNotAllowed:
        case AuthErrorCode.SsoUserNotFound:
        case AuthErrorCode.SsoUserInvalid:
        case AuthErrorCode.SsoEnvironmentNotFound:
        case AuthErrorCode.SsoStateMissing:
        case AuthErrorCode.SsoStateInvalid:
        case AuthErrorCode.SsoSessionInvalid:
          toast({
            message: "Single sign-on is unavailable.",
            variant: "error",
          })
          break
        default:
          throw new Error(err.detail)
      }
    } catch (error) {
      console.error(error)
      toast({
        message: "Service is unavailable. Please try again later.",
        variant: "error",
      })
    }
  }

  const { isSubmitting } = form.formState

  return (
    <Forms.Provider form={form} guard={false}>
      <Forms.Container.Page>
        <section className="flex w-80 flex-col justify-center">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void form.handleSubmit(onSubmit)(e)
            }}
            noValidate
            className="my-3 w-full space-y-7"
          >
            {!keygen.config.hasFixedAccount && <BackButton onClick={onBack} />}
            <Forms.Section.Header variant="auth" className="mb-1">
              Sign in to your account
            </Forms.Section.Header>

            {(!keygen.config.hasFixedAccount || !keygen.config.isCE) && (
              <div className="space-x-1 text-sm text-content-subdued select-none">
                {!keygen.config.hasFixedAccount && (
                  <>
                    Signing in to{" "}
                    {isMobile ? (
                      <Popover>
                        <PopoverTrigger onClick={(e) => e.stopPropagation()}>
                          <span className="inline-flex cursor-pointer items-center rounded-sm bg-content-subdued/30 px-1 py-0.5 font-mono text-content-muted">
                            {accountLabel}
                            <Undo2 className="ml-1 inline size-3" />
                          </span>
                        </PopoverTrigger>
                        <PopoverContent
                          sideOffset={4}
                          className="max-w-56 bg-background-4 text-content-muted"
                        >
                          <strong>Not the right account?</strong>
                          <br />
                          <Link
                            to="/auth"
                            search={{ redirect, env }}
                            className="text-primary"
                          >
                            Switch to a different one.
                          </Link>
                        </PopoverContent>
                      </Popover>
                    ) : (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Link
                            to="/auth"
                            search={{ redirect, env }}
                            className="inline-flex cursor-pointer items-center rounded-sm bg-content-subdued/30 px-1 py-0.5 font-mono text-content-muted"
                          >
                            {accountLabel}
                            <Undo2 className="ml-1 inline size-3" />
                          </Link>
                        </TooltipTrigger>
                        <TooltipContent
                          side="right"
                          align="start"
                          sideOffset={4}
                          className="max-w-56 bg-background-4 text-wrap text-content-muted"
                        >
                          <strong>Not the right account?</strong> Switch to a
                          different one.
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </>
                )}
                {!keygen.config.isCE && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        aria-label="Switch environment"
                        onClick={() => setEnvironmentOpen(true)}
                        className={cn(
                          "inline-flex h-6 cursor-pointer items-center rounded-sm px-1.5 py-0.5 align-bottom",
                          env
                            ? "bg-warning/30 text-warning"
                            : "bg-content-subdued/15 text-content-subdued/75",
                        )}
                      >
                        {env ? (
                          <GlobeLock className="size-3" />
                        ) : (
                          <Globe className="size-3" />
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent
                      side="right"
                      align="start"
                      sideOffset={4}
                      className="max-w-56 bg-background-4 text-wrap text-content-muted"
                    >
                      <strong>Environment:</strong>{" "}
                      {env ? (
                        <span className="font-mono">{truncate(env)}</span>
                      ) : (
                        "Global"
                      )}
                      <br />
                      <strong>Not the right environment?</strong> Switch to a
                      different one.
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>
            )}

            <Auth.Form.Fields include={["email"]} autoFocus="email" />

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loading.Dots className="bg-background" />
              ) : (
                "Continue"
              )}
            </Button>
          </form>

          {!keygen.config.isCE && (
            <Auth.Dialog.Environment
              open={environmentOpen}
              onOpenChange={setEnvironmentOpen}
            />
          )}
        </section>
      </Forms.Container.Page>
    </Forms.Provider>
  )
}

function PasswordStep({
  email,
  onOtpRequired,
  onAuthenticated,
  onBack,
}: {
  email: string
  onOtpRequired: (password: string, remember: boolean) => void
  onAuthenticated: (data: AuthData, remember: boolean) => Promise<void>
  onBack: () => void
}) {
  const isMobile = useMobile()
  const { env } = useSearch({ from: "/$accountId/auth/login" })
  const emailLabel = truncate(email)

  const form = useForm<Schemas.Auth.PasswordValues>({
    resolver: zodResolver(Schemas.Auth.PasswordSchema),
    mode: "onChange",
    defaultValues: { password: "", remember: true },
  })

  async function onSubmit({ password, remember }: Schemas.Auth.PasswordValues) {
    try {
      const { data, errors } = await keygen.authenticate({
        email,
        password,
        environment: env,
      })

      if (errors?.length) {
        const { code } = errors[0] as unknown as { code: AuthErrorCode }

        switch (code) {
          case AuthErrorCode.PasswordInvalid:
            form.setError("password", {
              type: "manual",
              message: "Invalid password. Please try again.",
            })
            break
          case AuthErrorCode.OtpRequired:
            onOtpRequired(password, remember)
            break
          default:
            throw new Error(errors[0]?.detail)
        }

        return
      }

      await onAuthenticated(data!, remember)
    } catch (error) {
      console.error(error)
      toast({
        message: "Service is unavailable. Please try again later.",
        variant: "error",
      })
      onBack()
    }
  }

  const { isSubmitting } = form.formState

  return (
    <Forms.Provider form={form} guard={false}>
      <Forms.Container.Page>
        <section className="flex w-80 flex-col justify-center">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void form.handleSubmit(onSubmit)(e)
            }}
            noValidate
            className="my-3 space-y-7"
          >
            <BackButton onClick={onBack} />
            <Forms.Section.Header variant="auth" className="mb-1">
              Enter your password
            </Forms.Section.Header>

            <div className="space-x-1 text-sm text-content-subdued select-none">
              Signing in as{" "}
              {isMobile ? (
                <Popover>
                  <PopoverTrigger onClick={(e) => e.stopPropagation()}>
                    <span className="inline-flex cursor-pointer items-center rounded-sm bg-content-subdued/30 px-1 py-0.5 font-mono text-content-muted">
                      {emailLabel}
                      <Undo2 className="ml-1 inline size-3" />
                    </span>
                  </PopoverTrigger>
                  <PopoverContent
                    sideOffset={4}
                    className="max-w-56 bg-background-4 text-content-muted"
                  >
                    <strong>Not the right email?</strong>
                    <br />
                    <button
                      className="cursor-pointer text-primary"
                      type="button"
                      onClick={onBack}
                    >
                      Switch to a different one.
                    </button>
                  </PopoverContent>
                </Popover>
              ) : (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      className="inline-flex cursor-pointer items-center rounded-sm bg-content-subdued/30 px-1 py-0.5 font-mono text-content-muted"
                      type="button"
                      onClick={onBack}
                    >
                      {emailLabel}
                      <Undo2 className="ml-1 inline size-3" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent
                    side="right"
                    align="start"
                    sideOffset={4}
                    className="max-w-56 bg-background-4 text-wrap text-content-muted"
                  >
                    <strong>Not the right email?</strong> Switch to a different
                    one.
                  </TooltipContent>
                </Tooltip>
              )}
            </div>

            <div className="space-y-2">
              <Auth.Form.Fields include={["password"]} autoFocus="password" />
              <Button
                variant="link"
                size="link"
                asChild
                className={cn(
                  isSubmitting
                    ? "pointer-events-none text-content-disabled"
                    : "pointer-events-auto text-secondary",
                  "w-fit",
                )}
              >
                <Link
                  to="/$accountId/auth/forgot"
                  params={{ accountId: keygen.config.id }}
                  search={{ email, env }}
                >
                  Forgot password?
                </Link>
              </Button>
            </div>

            <Auth.Form.Fields include={["remember"]} />

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loading.Dots className="bg-background" />
              ) : (
                "Sign in"
              )}
            </Button>
          </form>
        </section>
      </Forms.Container.Page>
    </Forms.Provider>
  )
}

function VerifyStep({
  email,
  password,
  remember,
  onAuthenticated,
  onPasswordInvalid,
  onBack,
}: {
  email: string
  password: string
  remember: boolean
  onAuthenticated: (data: AuthData, remember: boolean) => Promise<void>
  onPasswordInvalid: () => void
  onBack: () => void
}) {
  const { env } = useSearch({ from: "/$accountId/auth/login" })
  const [otpMethod, setOtpMethod] = useState<OtpMethod>(OtpMethod.Totp)

  const form = useForm<Schemas.Auth.VerifyValues>({
    resolver:
      otpMethod === OtpMethod.BackupCode
        ? zodResolver(Schemas.Auth.BackupCodeSchema)
        : zodResolver(Schemas.Auth.VerifySchema),
    defaultValues: { otp: "" },
  })

  function toggleOtpMethod() {
    form.reset()
    setOtpMethod(
      otpMethod === OtpMethod.Totp ? OtpMethod.BackupCode : OtpMethod.Totp,
    )
  }

  async function onSubmit({ otp }: Schemas.Auth.VerifyValues) {
    try {
      const { data, errors } = await keygen.authenticate({
        email,
        password,
        otp,
        environment: env,
      })

      if (errors?.length) {
        const { code } = errors[0] as unknown as { code: AuthErrorCode }

        switch (code) {
          case AuthErrorCode.OtpInvalid:
            form.setError("otp", {
              type: "manual",
              message: OtpMethodInvalidMessages[otpMethod],
            })
            if (otpMethod === OtpMethod.Totp) {
              form.setValue("otp", "")
            }
            break
          case AuthErrorCode.PasswordInvalid:
            toast({
              message: "Invalid password. Please try again.",
              variant: "error",
            })
            onPasswordInvalid()
            break
          default:
            throw new Error(errors[0]?.detail)
        }

        return
      }

      await onAuthenticated(data!, remember)
    } catch (error) {
      console.error(error)
      toast({
        message: "Service is unavailable. Please try again later.",
        variant: "error",
      })
      onBack()
    }
  }

  const isSubmitting = form.formState.isSubmitting

  return (
    <Forms.Provider form={form} guard={false}>
      <Forms.Container.Page>
        <section className="flex w-80 flex-col justify-center">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void form.handleSubmit(onSubmit)(e)
            }}
            noValidate
            className="my-3 space-y-7"
          >
            <BackButton label="Return to Login" onClick={onBack} />
            <Forms.Section.Header variant="auth">
              {otpMethod === OtpMethod.BackupCode
                ? "Enter a backup code"
                : "Enter your authentication code"}
            </Forms.Section.Header>
            <p className="text-sm text-content-muted">
              {otpMethod === OtpMethod.BackupCode
                ? "Enter one of the backup codes you saved when you enabled 2FA."
                : "Check your 2FA app and enter the code to log in."}
            </p>

            <div className="space-y-2">
              {otpMethod === OtpMethod.Totp && isSubmitting ? (
                <div className="flex h-15 items-center justify-center">
                  <Loading.Dots />
                </div>
              ) : (
                <Auth.Form.Fields
                  include={[
                    otpMethod === OtpMethod.BackupCode ? "backupCode" : "otp",
                  ]}
                  onOtpComplete={(value) => {
                    form.setValue("otp", value, { shouldValidate: true })
                    void form.handleSubmit(onSubmit)()
                  }}
                />
              )}
              <Button
                type="button"
                variant="link"
                size="link"
                className="w-fit"
                disabled={isSubmitting}
                onClick={toggleOtpMethod}
              >
                {OtpMethodToggleLabels[otpMethod]}
              </Button>
            </div>

            {otpMethod === OtpMethod.BackupCode && (
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <Loading.Dots className="bg-background" />
                ) : (
                  "Sign in"
                )}
              </Button>
            )}
          </form>
        </section>
      </Forms.Container.Page>
    </Forms.Provider>
  )
}

function SsoStep({
  redirectUrl,
  onCancel,
}: {
  redirectUrl: string | null
  onCancel: () => void
}) {
  const [loading, setLoading] = useState(false)
  const { redirect } = useSearch({ from: "/$accountId/auth/login" })

  function onContinue() {
    if (!redirectUrl) return

    setLoading(true)
    if (redirect) setPendingRedirect(redirect)
    window.location.href = redirectUrl
  }

  return (
    <section className="flex w-80 flex-col justify-center">
      <div className="space-y-4">
        <BackButton onClick={onCancel} />
        <Forms.Section.Header variant="auth">
          Single sign-on required
        </Forms.Section.Header>
        <p className="text-sm text-content-muted">
          <b>Your organization requires single sign-on.</b> You will be
          redirected to your organization's identity provider for
          authentication.
        </p>

        <div className="mt-8 flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="flex-1"
            disabled={loading}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="lg"
            className="flex-1"
            autoFocus
            disabled={loading}
            onClick={onContinue}
          >
            {loading ? (
              <Loading.Dots className="bg-background" />
            ) : (
              "Continue to IdP"
            )}
          </Button>
        </div>
      </div>
    </section>
  )
}
