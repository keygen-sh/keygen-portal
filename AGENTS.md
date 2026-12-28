# Agents

Keygen Portal is a React 19, TypeScript and Vite SPA built on TanStack Router,
Query and Table, react-hook-form, Zod, Tailwind v4 and Radix. It talks to
Keygen's API through the in-repo SDK in `src/keygen`.

Portal is highly uniform. Most agent mistakes here come from writing the
textbook React or TanStack idiom where Portal already has one way of doing the
job. Before writing code, open the nearest sibling and copy its shape. When
this file and the code disagree, follow the dominant pattern in the code and
say so.

## Working agreements

- **Match the size of the ask.** A one-line smell gets a one-line fix. Don't
  refactor, consolidate, rename or tidy code near your change, and don't
  convert legacy code to the patterns below unless that is the task. These
  rules describe how to write new code.
- **Reuse, don't invent.** Before fixing a bug, find how that class of bug was
  fixed before (`git log --grep`, `git log -S`) and reuse the mechanism. Ask
  before adding anything Portal doesn't already have: a dependency, a context
  or provider, a helper hook, an option on a shared hook, a file split, a CSS
  token, a test setup.
- **Mirror the reference.** When asked to build something "like X", read X end
  to end and copy its helpers, props, loading states and types 1:1. Licenses
  are the reference resource, then policies and event logs. Products predate
  current conventions, so don't copy them.
- **Ask when a request has two shapes.** "Add option X" can mean extending a
  control or replacing it. Name both readings and ask. Given an explicit list,
  implement it literally and add nothing.
- **Never revert changes you didn't make.** The working tree is often being
  edited by someone else. Treat unexpected changes as intentional.
- **No code comments** unless asked. Carry intent in names. No
  `eslint-disable`, `@ts-ignore`, `@ts-expect-error` or `any`: `src` has none.
- **No em dashes** in code, UI copy, seed data, docs or commit messages.
- **The API is the contract.** Confirm request and response shapes in the API
  source ([keygen-sh/keygen-api][keygen-api]), not in the demo mock or from
  memory. Portal is the frontend only: if a task needs an API change, say so.

## Commands

| Command | Purpose |
| :------ | :------ |
| `pnpm dev` | Start Vite. Also regenerates the route tree. |
| `pnpm lint`, `pnpm lint:check` | ESLint, with and without fixes. |
| `pnpm format`, `pnpm format:check` | Prettier, with and without writes. |
| `pnpm generate:routes` | Regenerate `src/routeTree.gen.ts`. |
| `pnpm build` | Generate routes, typecheck with `tsc -b`, and build. |
| `pnpm test` | Vitest. There are no test files yet. |

CI runs `generate:routes`, `lint:check`, `format:check`, `build` and `test`
for Keygen CE and Keygen EE, in singleplayer and multiplayer mode. Run `pnpm
lint` and `pnpm format` before every commit (see [committing](#committing)).
Don't run the others unless asked.

Never edit or commit `src/routeTree.gen.ts` (generated and gitignored), `dist`,
or any `.env*` file other than `.env.sample`. A new route file is missing from
the route types until the tree regenerates on `pnpm dev`: don't cast around it.

## Committing

Before every commit, run:

```bash
pnpm lint
pnpm format
```

Include whatever they change in that same commit. Never make a separate lint
or format commit.

Both commands run over all of `src`, so only stage the files that belong to the
commit. Leave changes to unrelated files unstaged.

Commit messages are one lowercase imperative line that starts with `add`,
`fix`, `update`, `refactor` or `remove`, with no scope prefix and no trailing
period. Make one commit per feature surface, not one per file or layer. The
default branch is `master`.

## Pull requests

Keep a pull request's description short and easy to digest. A reviewer should
get the change in under a minute, and the diff has the details.

- **Titles** follow the commit message format.
- **Open with a sentence or two** on what changes and why. Link what it
  depends on first, e.g. `Closes #123.` or `Requires <API pull request>.`
- **Add bullets only when there's more than one change.** One sentence each,
  on behavior, not files, functions or commits. Five at most.
- **End with "Worth knowing:"** only for what a reviewer would trip over, e.g. a
  known limit, a merge order or something untested.
- **Show UI changes** with screenshots at the bottom, below a `---`.
- **Leave out** headings, test plans, checklists and lists of passing checks.

## Layout

| Path | Holds |
| :--- | :---- |
| `src/routes` | Thin route files: guards, search validation, titles. |
| `src/pages` | Page components, e.g. `Page.App.License.List`. |
| `src/components/<resource>` | `form/`, `dialog/`, filter bar and attribute groups, behind a namespace barrel. |
| `src/components/ui` | Radix and shadcn primitives, modified locally. |
| `src/components` | Shared kits: `Forms`, `Tables`, `Attribute`, `Property`, `Filters`, `Search`, `Motion`, `Skeletons`, `Loading`. |
| `src/queries` | Every `useQuery` and `useMutation`, one file per resource. |
| `src/keygen` | The API SDK: one endpoint per file, plus `client`, `config` and session. |
| `src/schemas` | Zod schemas, consumed as `Schemas.<Resources>.*`. |
| `src/types` | Resource types, enums, and label, variant and description maps. |
| `src/lib` | Pure helpers, per resource and per concern. |
| `src/hooks` | Shared hooks, including `use-<resource>-table-columns.tsx`. |
| `src/contexts`, `src/providers` | Session, environment and permissions. |
| `src/demo` | The in-browser mock API served at `/demo`. |

Data flows one way: route, page, component, `src/queries` hook,
`keygen.<resource>.<verb>()`, API. Files and folders are kebab-case and plural
per resource, except the singular page folder (`src/pages/app/license/`).

## Effects, state, and refs

`useEffect` and `useLayoutEffect` are only for synchronizing with something
outside React: DOM measurement, observers, `window`, `document` or `matchMedia`
listeners, timers and rAF, browser storage, `router.subscribe`, or a
third-party imperative API. Every such effect returns its cleanup and lists
complete dependencies. ESLint will not flag a wrong effect, so you have to.

Never use an effect to fetch, derive a value, mirror props into state, guard or
redirect a route, react to a query or mutation, reset state when something
closes, or seed a form. Forms, column hooks and all but one legacy page contain
no effects at all. Each of those jobs has a primitive:

| You want to | Use | Copy from |
| :---------- | :-- | :-------- |
| Guard a route on the session | `beforeLoad` + `restoreSession()` + `redirect({ ..., replace: true, throw: true })` | `src/routes/$accountId/app.tsx` |
| Guard a route on a permission or edition | `beforeLoad` + `requirePermission(context.queryClient, "license.read")` or `keygen.config.isCE` | `src/routes/$accountId/app.permissions.tsx` |
| Redirect using server data | `beforeLoad` + `context.queryClient.ensureQueryData(...)` | `src/routes/$accountId/app.index.tsx` |
| Show not found for a missing resource | `if (xError && !xFetching) notFound({ throw: true })` after the hooks | `src/pages/app/license/details.tsx` |
| Keep list filters and pagination | URL search via `useFilterSearch` and `useCursorSearch` | `src/pages/app/license/list.tsx` |
| Fetch data | a hook in `src/queries` | `src/queries/licenses.ts` |
| Fetch only when ready | `enabled`, or an empty id for `useGet*` | `src/queries/search.ts` |
| Act after a mutation | `await x.mutateAsync()` in the handler | `src/pages/app/license/details.tsx` |
| Update the cache after a mutation | `onSuccess` in the hook's `useMutation` | `src/queries/licenses.ts` |
| Finish a slow mutation after unmount | `useMutation({ onSuccess, onError })`, per-call data via variables | `useExportExpiringLicenses` in `src/queries/analytics.ts` |
| Derive a value | a `const` during render, `useMemo` if costly | `src/components/analytics/dashboard.tsx` |
| Close a dialog when its query fails | derive `open && !hasError` | `src/components/licenses/dialog/advanced.tsx` |
| Make state follow a prop | compare with previous-value state during render | `src/components/number-input.tsx` |
| Reset a child when its identity changes | `key` | `Calendars.DatePicker` in `src/components/licenses/form/fields.tsx` |
| Reset dialog state on close | a `handleOpenChange` wrapper | `src/components/guard-modal.tsx` |
| Prefill an edit form | `useForm({ values, resetOptions: { keepDirtyValues: true } })` | `src/components/entitlements/form/edit.tsx` |
| Read a form value | `useWatch`, never `form.watch()` | `src/components/licenses/form/edit.tsx` |
| Clear field B when field A changes | in A's `onChange`: `field.onChange(v)`, then `form.resetField("b")` | `src/components/policies/form/fields.tsx` |
| Block navigation on unsaved changes | nothing: `Forms.Provider` already does it | `src/components/forms/guard.tsx` |
| Share client state across components | a module store + `useSyncExternalStore` | `src/hooks/use-favorites.ts` |
| Load a persisted value | `useState(() => read())` | `src/hooks/use-active-environment.ts` |
| Switch the active environment | `await select(environmentOrNull)` from `useEnvironment()` | `src/components/sidebar/combobox.tsx` |
| Set the tab title | `head: titleHead("X")` or `<DocumentTitle />` | `src/components/document-title.tsx` |
| Search as the user types | pass the value to the query hook: no debounce | `src/components/search/select.tsx` |

In addition:

- **State has one home.** Server data lives in query hooks, list filters and
  pagination in the URL, form state in react-hook-form, and session,
  environment and permissions in their three contexts. There is no state
  library. Don't add a context or provider for client state.
- **Storage stays behind functions.** `localStorage` and `sessionStorage` are
  only touched in `src/lib` and `src/keygen`, never in a component.
- **There is no React Compiler.** Memoize only where identity matters: table
  `columns`, context values, effect dependencies, a `getSnapshot`, and a form's
  `handleSubmit`. Page handlers are plain functions. Don't add `memo()` without
  a measured render problem.
- **Refs are for DOM nodes, timer handles and bookkeeping that never affects
  render.** Don't add `useLatest`, `usePrevious`, `useIsMounted`,
  `useDebounce` or `useLocalStorage` style helpers.
- **There is no SSR.** Mounted flags and hydration guards are never needed.
- **`throw` only `Error`s.** `@typescript-eslint/only-throw-error` is on, which
  is why redirects and not-founds use the `{ throw: true }` option.

## Routing and navigation

- **Route files are thin**: `createFileRoute(path)({ head, component,
  validateSearch, beforeLoad })` with `component: () => <Page.App.X />`. No
  hooks, and no export other than `Route`.
- **Names are flat dot notation** under `src/routes/$accountId`:
  `app.<plural>.tsx` and `app.<plural>.$id.tsx`, where `<plural>` is the API's
  `data.type` (`webhook-endpoints`) and the param is always `$id`. Ask before
  adding a top-level segment: it would shadow an account slug.
- **A `$id` route has only `component`.** It is a child of its list route and
  inherits the list's guard and search validation. Never give it `head`,
  `beforeLoad` or `validateSearch`.
- **Redirect with `redirect({ ..., replace: true, throw: true })`** as a bare
  statement, and 404 with `notFound({ throw: true })`. Never `throw
  redirect(...)`, and never `return redirect(...)` from `beforeLoad`: it
  breaks context inference for every child route.
- **`validateSearch` is hand-written narrowing, never Zod.** Start from
  `cursorSearch(search)` and add one `typeof` line per key. A key it doesn't
  return is silently dropped from the URL, so add the line with the filter,
  and check it before passing `search` to a `GoToButton`.
- **Titles** come from `head: titleHead("Label")` on list, static and auth
  routes, and from `<DocumentTitle title={...} />` as the first child of a
  details page. Never both, and never on a layout or `$id` route.
- **Pages fetch with query hooks.** Loaders only resolve redirects, and
  nothing reads loader data. Ask before adding a data loader, a per-route
  `pendingComponent` or `errorComponent`, a `.lazy.tsx` file or `React.lazy`.
- **Read params with `useParams({ from: "/$accountId/app/licenses/$id" })`**
  and search with `useSearch({ from })`, never by importing a route module.
- **List and details wrappers** (`src/pages/app/licenses.tsx`) render
  `<Motion.Slide prerender>` around the list page or `<Motion.Outlet key>`.
  Never a plain `<Outlet />`, and never `prerender` anywhere else.
- **A missing resource bounces to its list.** The details page throws
  `notFound`, and `Page.NotFound` sends `$id` routes back to the list. Don't
  add your own redirect.
- **Navigation renders a real anchor**, so it opens in a new tab: `<Link>`,
  `GoToButton`, `ResourceLink`, or `DataTable`'s `getRowLink`. Never navigate
  from `onClick` or `onRowClick`. A widget inside a linked row calls
  `preventDefault()` and `stopPropagation()`, and a column that renders its
  own `<a>` sets `meta: { link: false }`.
- **Build row links with `useResourceLink()`** and post-create navigation with
  `useResourceNavigate()`. Both set `state.from`, which is how the breadcrumb
  returns to the filtered list. Go back with `<BackButton />`,
  `useBackNavigate()` or `useBreadcrumbBackNavigate()`, never a hard-coded
  list path.
- **`navigate()` is for submit and mutation-success handlers**, called as
  `void navigate(...)`. Always pass `params: { accountId: keygen.config.id }`,
  read at render or call time, never into a module-level constant.
- **In-app paths come from the router**, not `window.location.pathname`: the
  demo runs under a `/demo` basepath. Post-login return targets are `/goto/...`
  strings handled by `loginSearch`, `parseRedirect` and `redirectTarget` in
  `src/lib/auth.ts`, never a raw path in `?redirect=`.
- **The sidebar is the `VIEWS` registry** in `src/lib/views.ts`. A route's
  `requires` entry there mirrors its `beforeLoad` guard: change both together.

## The API SDK

- **One endpoint per file.** `src/keygen/<resource>/<verb>.ts` starts with
  `config.validate()` and default-exports one async function for one HTTP
  method and one path, registered in the resource's `index.ts` (`export {
  default as checkIn } from "./check-in"`). Never switch endpoints inside a
  function, or add a parameter that exists for one consumer.
- **Only `src/keygen` calls `client.request`**, and nothing else fetches the
  API. Callers use `keygen.<resource>.<verb>()` through `import * as keygen
  from "@/keygen"`, from a hook in `src/queries` or a route guard.
- **`client.request` resolves with `{ errors }` on a 4xx or 5xx. It does not
  reject.** The query hook checks and throws: `if (response.errors) throw new
  APIError(response.errors[0])`. Always wrap in `APIError`: forms only map
  field errors from `APIError` instances.
- **`PATCH` sends attributes only.** Relationships have their own files:
  `change-<rel>.ts` (`PUT` with `{ data: { type, id } }` or `{ data: null }`),
  `attach-<rel>.ts` and `detach-<rel>.ts`. Create attributes go through
  `compact()`. Update attributes are sent as given, so `null` clears a field.
- **`create.ts` and `update.ts` spread the rest of the form values into
  `attributes`**, so destructure out every form-only key and relationship id.
- **Leave `environment` off a request** to use the active environment, and
  pass `null` to force the global scope. Forward an override with
  `...(environment !== undefined ? { environment } : {})`. Pass `root: true`
  for endpoints that are always global, and `prefix: PRIVATE_API_PREFIX` for
  private ones (analytics). Never set `Authorization` or `Keygen-Environment`
  by hand.
- **`src/keygen/config.ts` is the only reader of `import.meta.env.VITE_*`.**
  Everything else reads `keygen.config.*`, which the demo overrides. A new
  variable also goes in `env.d.ts`, `.env.sample` and the README's
  configuration table.

## Queries and mutations

- **Every `useQuery` and `useMutation` lives in `src/queries/<resource>.ts`**,
  imported by path (`@/queries/licenses`) and named after the SDK function it
  wraps: `use{Get,List,Create,Update,Remove}<Resource>`,
  `useChange<Resource><Rel>`, `useAttach<Resource><Rels>`,
  `use<Verb><Resource>`. Deletion is `useRemove*`.
- **Keys are inline arrays that end in the environment**, with `code` from
  `useEnvironment()`: `["licenses", { environment: code, ...params }]`,
  `["licenses", id, { environment: code }]` and `["licenses", id,
  "entitlements", { environment: code, ...params }]`. No key factories,
  `queryOptions` helpers, suspense or infinite queries, or optimistic updates.
- **A query sets `queryKey`, `queryFn` and `enabled`, nothing else.**
  `useGet<Resource>(id)` takes only the id. List hooks take `(params?: {
  cursor?, pageSize?, filters? }, options?: { enabled?: boolean })`, read
  `params?.x`, spread `...params` into the key, and return `{ ...query, data:
  query.data?.data ?? [], links: query.data?.links }`. No destructured
  defaults in a signature: rely on the API's defaults.
- **Keep hooks pure.** Never add `staleTime`, an options bag on a `useGet*`, a
  `parent` param or a hook-valued prop for one consumer. Two resources that
  need the same list UI get two thin components, each calling its own hook.
- **Leave the `QueryClient` defaults alone**: `retry: false`, a 5 minute
  `staleTime`, no refetch on focus. Stale data means a missing invalidation in
  a hook's `onSuccess`, not a missing refetch option. Never add a retry
  anywhere: it turns a partial API outage into a full one.
- **Mutations are `useMutation<TData, APIError, TVariables>`** and do their
  cache work in the hook's `onSuccess`: `setQueryData` on the detail key, then
  `await invalidateQueries` on `[resource, { environment: code }]`. That key
  only matches lists, so write or invalidate the detail and any child key
  explicitly, and `removeQueries` on delete. Hooks are otherwise silent:
  toasts, closing dialogs and navigation happen in the component's handler.
- **Bind a mutation and dot-access it**: `const createGroup =
  useCreateGroup()`, then `await createGroup.mutateAsync(values)` and
  `createGroup.isPending`. Never destructure `{ mutate }`. Queries are the
  opposite: `const { data: license, isLoading: licenseLoading } =
  useGetLicense(id)`.
- **`useUpdate<Resource>(id)` fetches the resource fresh, `diff`s it against
  the values, and `PATCH`es only what changed.** When a form encodes a value
  differently from the API, put the same `normalize*` helper in the form
  prefill and in the hook's diff baseline.
- **Paginate with server cursors only**: `{ cursor, pageSize }` plus
  `cursorFromLink(links?.next)`. There are no totals or page counts. Never
  fetch a capped page and slice it.
- **Picker option lists stay on the API's default page of 10**, plus search.
  Label a selection outside that page from rows the form already holds
  (`attachedEntitlements`, `selectedPolicy`). `limit: 100` is only for a
  form's own relationship rows.
- **Handle `isError` as well as `isLoading`** when resolving an id that came
  from analytics or logs. Without retries a 404 settles at once, and blanks
  read as real data.
- **There are two `useSearch` hooks.** `@/queries/search` is the API search:
  it needs 3 or more characters, and any key without a `search_<key>` scope on
  the API model fails the whole request, which renders as "no results".
  `@tanstack/react-router`'s is for route search params.

## Forms and schemas

- **Compose** `Forms.Provider`, then `Forms.Container.Dialog` (or `.Page`),
  then `Forms.Layout.Wizard` for create or `Forms.Layout.Sheet` for edit,
  duplicate and inline settings forms. Forms live in
  `src/components/<resource>/form/{create,edit,duplicate,fields}.tsx` and are
  used as `<Licenses.Form.Create open onOpenChange />`. "Sheet" always means
  this layout, never `ui/sheet`.
- **In `onSubmit`, resolving means success and throwing means failure.** The
  layout closes and resets on resolve. So `await x.mutateAsync(...)`, toast
  success, let errors propagate, and pass `errorMessage` and `isPending` to
  the layout. Don't `try`/`catch`: the layout maps the `APIError` pointer onto
  its field.
- **After `settleCreateEntitlements`, `settleCreateUsers` or
  `settleInviteUsers` returns `null`, `throw new Error(...)`.** A bare
  `return` resolves the handler, which closes the form over the errors the
  helper just set. Attach relationships after a create with
  `settleRelationships({ message, steps })`, and let it own the toasts.
- **A layout keeps the `onSubmit` from its first render.** Read inputs from
  the `values` argument, `form.getValues()` and mutation objects, not from
  state that changes after mount.
- **Edit forms** seed with `values` and `resetOptions: { keepDirtyValues: true
  }`, and submit `pickDirtyValues(form, values)`, never the full snapshot.
  Call a `useChange*` mutation only when its key is in that result. Never
  `form.reset()` in an effect.
- **Schemas** live in `src/schemas/<resources>.ts` (`BaseShape`, `UpdateShape
  = BaseShape.partial()`, `CreateSchema`, `UpdateSchema`, `z.input` types
  named `*FormValues`, `z.output` types named `*Values`), are registered in
  `src/schemas/index.ts`, and are consumed as `Schemas.Licenses.CreateValues`.
  Don't declare a `z.object` in a component file.
- **`useForm` takes `zodResolver` and `mode: "onChange"`.** Resource forms use
  three generics (`useForm<CreateFormValues, unknown, CreateValues>`), while
  auth and account forms use one. Match the siblings, and never add a
  type-changing transform to a single-generic form: keep `""` in the form and
  map it where it's consumed (`value || undefined`).
- **Add a field inside the resource's `form/fields.tsx`**: a file-local
  `<Name>Field` component, a `case` in the dispatcher, and an entry in
  `INCLUDE_DEFAULT_FIELDS`. A field is `FormField`, `FormItem`,
  `Forms.Field.Header`, `FormControl`, then `FormMessage`, with its tooltip
  from the `<Resource>FormFieldDescriptions` maps in `src/types`. Don't split
  fields into files, add a field context, or change a dispatcher's default:
  pass `fieldVariant` explicitly.
- **Wizard steps** are direct children of the layout, and `fields={[...]}` on
  `Forms.Section.Step` names every field in the step. It drives validation and
  error jumps, and a missing or misspelled name is silently skipped.
- **Name a to-one relationship field `<rel>Id`, and list every schema key in a
  create form's `defaultValues`** (`""`, `null`, `[]`). API errors only map
  onto fields that follow both rules.
- **Numeric fields** render `NumberInput` (`@/components/number-input`),
  `ByteSizeInput` or `DurationInput`, validated by `NumberSchema` or
  `CoercedNumberSchema` from `src/schemas/numbers.ts`. Never `<Input
  type="number">` or a bare `z.number()`: both silently drop garbage input.

## Pages, tables, and details

- **Pages** are `src/pages/app/<singular>/{list,details}.tsx` plus the wrapper
  `src/pages/app/<plural>.tsx`, all registered in `src/pages/app/index.ts`.
  List pages copy `src/pages/app/license/list.tsx`.
- **Columns** live in `src/hooks/use-<resource>-table-columns.tsx`, built with
  `createTableColumnHelper<T>()` (`column.id`, `column.attr`, `column.rel`)
  inside `useMemo(() => [...], [])`. Never fetch in the hook: resolving another
  resource's label belongs in a `Tables.*Cell`.
- **Details pages** copy `src/pages/app/license/details.tsx`
  (`entitlement/details.tsx` is the smallest complete one):
  - The badges above the title are `TooltipBadge`s fed by the `<X>Labels`,
    `<X>Variants` and `<X>Descriptions` maps. Always pass a tooltip.
  - The `h1` shows the name or the `(name not set)` placeholder, never an id.
  - Each attribute is `<Attribute.Field variant="none">` wrapping
    `<Attribute.Value type=... tooltip={LicenseAttributeDescriptions.key} />`.
    Use `type="raw"` for values that must show verbatim (codes, URLs, keys):
    `"string"` and `"enum"` are humanized.
  - Relationships are `Attribute.Field variant="text"` rows in a
    `CollapsibleCard`: `<ResourceLink linkage={...} />` for to-one, a filtered
    "View all" `GoToButton` for to-many. Environment uses
    `emptyLabel="Global"`, and account is omitted.
  - An inline to-many card branches on error, then loading, then items or
    "None". An error is never relabeled as empty.
  - Sidebar properties and header action menus each exist twice, for desktop
    and mobile. Change both, and add a new action's permission to the
    surrounding `<Can.Any permissions>` list.
  - Dialog visibility is one `open` state object with `toggleOpen(key,
    value)`. Dialogs mount at the bottom under `{license && ...}` with
    `id={license.id}`: the route param can be an alias.
  - Destructive actions go through `<ConfirmationModal
    variant="destructive">`, with `confirmText` for deletes.
- **Dialogs** live in `src/components/<resource>/dialog/<role>.tsx` and are
  re-exported by role (`Licenses.Dialog.Entitlements`). A dialog that lists
  data owns one fixed hook, gated with `{ enabled: open }`.
- **Empty values** are a disabled badge reading `Not set`, `Never`, `None`,
  `Global` or `Unlimited`. In a table cell, guard first and return
  `<Tables.EmptyCell label="Never" />`. Never `--` or muted text, and prefer
  `||` over `??` so that `""` counts as empty.
- **Labels use the API's field name** in sentence case: Whodunnit, Requestor,
  Max machines. Never a friendlier synonym. When you label a field, sweep its
  other surfaces: list column, skeleton header, filter bar, feed and details.
- **A resource referred to by label** is `name || truncateId(id)` (from
  `@/lib/truncate`), or `getUserLabel(user)` for users. Never a key, a
  fingerprint or a full id. A present relationship whose target has no name is
  not empty: tables show its id as a `ClipboardButton`.
- **Timestamps** render through `<TimestampCell>` in tables, `<Attribute.Value
  type="date">` on details pages and `<Property.Field type="date">` in the
  sidebar. Never `toLocaleDateString` or a date-fns `format`: local formatting
  drifts a day against the API's UTC. Durations in seconds use
  `type="duration"`, and byte sizes use `type="bytes"`.
- **Loading** is `Skeleton` blocks, and `Loading.Dots` inside a pending
  button. No spinners.
- **Tables**: no transform or transform animation on a `DataTable` cell or row
  (borders vanish at fractional pixel ratios), and no totals or jump-to-page.

## Types, naming, and style

- **API-facing strings equal the API's.** The `Resource<"webhook-endpoints",
  ...>` literal, the body `type`, the URL and route segment and the query key
  root are all the plural JSON:API `data.type`. Permissions (`license.read`),
  event names and `EventLogs.Feed` filters use the singular. Shorten JS
  identifiers only.
- **API enums are string `enum`s in `src/types/<resource>.ts`** whose values
  are the exact API literal. Their display lookups are typed records beside
  them (`LicenseStatusLabels`, `LicenseStatusVariants`: `Readonly<Record<
  LicenseStatus, ...>>`), indexed at the call site. Never wrap a record in a
  helper, and never expand a large or open domain into a record: those keep a
  `lib` function (`eventLogBadgeVariant`).
- **Each layer owns one kind of thing.** `src/types` holds types, enums and
  const records: no functions, and no imports from `lib`, `hooks` or
  `components`. `src/lib` holds pure functions. Hooks go in `src/hooks` or
  `src/queries`. Extend the resource's existing file before creating one.
- **Exports.** Components, pages and SDK verbs are `export default function`,
  re-exported by the folder's `index.ts` and reached through its namespace:
  `import * as Licenses from "@/components/licenses"`, then
  `Licenses.Form.Create` and `Licenses.Dialog.Advanced`. Hooks, queries, `lib`,
  schemas and types are named exports imported by file path
  (`@/types/licenses`). Import through `@/`, or `./` for a sibling, never
  `../`. Props are `interface XProps`.
- **Report a handled error with a bare `console.error(error)`.** It is already
  forwarded to error tracking, so never call Sentry directly, add a capture
  helper, or `console.error` an expected condition. No `console.log`.
- **Toast with `toast({ message, variant })` from `@/lib/toast`**, never
  `sonner` directly. Success copy reads "License created", with no period.
- **Permission lists are `readonly Permission[]`** and mirror the API's
  `permission.rb`. Untyped lists have drifted from the API before.

## Permissions, editions, environments, and auth

- **Gate by permission only**: `<Can permission>` and `<Can.Any permissions>`
  in JSX, `usePermissions()` in logic, `require*Permission` in `beforeLoad`.
  Never gate by role, intersect token permissions, or trim a permission picker
  to what a role may hold. The API is the authority, and its 403 or 422
  surfaces as an error.
- **Never build a permission set from raw `attributes.permissions`.** Use
  `resolvePermissions(raw, role)` from `@/lib/permissions`: it expands the `*`
  wildcard, and Keygen CE returns no `permissions` attribute at all.
- **Writable `permissions` are EE-only, and need three gates.** Strip them
  from the request body in the SDK with `config.isCE`. Swap the field at the
  form's call site: `keygen.config.isCE ? <Permissions.Upgrade /> :
  <Licenses.Form.Fields include={["permissions"]} />`. Wrap the details
  section in `{!keygen.config.isCE && ...}`.
- **Read edition and deployment flags from `keygen.config`** (`isCE`,
  `isCloud`, `isTokenAuthenticated`, `isSessionAuthenticated`), or from
  `useEdition()` and `useCloud()`. `isCloud` does not mean "is EE".
- **A feature locked by edition or plan shows a `LockedOverlay` upsell**, not
  nothing. Reuse `Permissions.Upgrade`, `EventLogs.Upgrade` and
  `RequestLogs.Upgrade`.
- **Support both auth schemes**: token (an `Authorization` header from
  storage) and session (cookies, no token). Never assume a token exists.
- **`keygen.login`, `keygen.relogin` and `keygen.logout` own storage and
  client priming.** Call sites only call `session.setUser` and navigate.
  Restore a session only with `restoreSession()`, and don't handle a 401 per
  call: the client dispatches `keygen:session-expired`.
- **Change the active environment only with `await select(...)`** from
  `useEnvironment()`, in a handler. It updates the client, storage, context
  and caches together. A session that logged in with `?env=` is pinned to a
  root environment (`keygen.rootEnvironment.get()`), where `select()` does
  nothing and a change goes through `Auth.Dialog.Reauthenticate`.
- **Never mint an environment token on page load.** They don't expire, so they
  come only from `useGetOrCreateEnvironmentToken()`.

## Styling and UI

- **Color only with the tokens in `src/index.css`**: `text-content-*`,
  `bg-background` and `bg-background-1` to `-5`, `primary`, `secondary`,
  `warning`, `destructive`. Never a Tailwind palette class (`text-red-500`) or
  a hex value. Don't add CSS variables or `@theme` entries: when a component
  needs a different light and dark treatment, use `dark:` classes in it.
- **Text tones** run `text-content-loud`, `-muted`, `-normal`, `-subdued`,
  `-disabled`, loudest first. `text-content-muted` is the default body color,
  not a dim one. `bg-muted` is not a surface.
- **`md:` is the only breakpoint**, redefined to 960px. Write mobile-first,
  and branch in JS with `useMobile()`. Full-height page containers use
  `h-screen`, which is redefined to make room for the demo banner.
- **`src/components/ui` is repo-owned** and has diverged from shadcn. Reuse
  its variants, extend a file in place when you must, and never regenerate one
  with the shadcn CLI.
- **Variants carry meaning.** Badges: `secondary` is informational, then
  `success`, `warning`, `destructive`, and `disabled` for an empty value.
  Buttons: the default for the one main action, `outline` for secondary ones,
  `ghost` for icon buttons, `destructive` to confirm a delete. Never recolor
  either with classes.
- **Compose classes with `cn()`**, `className` last. Icons are `lucide-react`
  only, sized with `size-4`.
- **Detail sections are `CollapsibleCard`s**, which own horizontal overflow.
  Scroll with `ScrollArea`, not `overflow-auto`.
- **Animate through `@/components/motion`** (`Motion.Slide`, `Resize`,
  `Rise`), with a `transform` string, never `x` or `y`.

## The demo

`/demo` serves Portal against an in-browser mock API (`src/demo`) that ships in
every build.

- **Mirror API-facing changes in the mock, in the same change**: a `mockRoute`
  in `src/demo/handlers/<resource>.ts` for each SDK endpoint, the serializer,
  validation and seed for each attribute, and a predicate for each list
  filter. Nothing type-links the mock to the SDK, and it silently ignores
  query keys it doesn't know.
- **Never read `config.isDemo` or import `@/demo`** in components, pages,
  routes, queries or hooks. Make the mock behave like the API.
- **Seeds are deterministic**: `seed.rng` and the `seed.daysAgo` style
  helpers, never `Math.random` or `Date.now`. Seed data uses `.example`
  domains.

## Not templates

These predate the rules above. Don't copy them, and don't fix them unprompted.

- Products (`src/pages/app/product`, `src/schemas/products.ts`), the check-out
  forms, and `src/components/policies/form/create.tsx`.
- Effects that navigate or mirror state: `src/layouts/app-layout.tsx`,
  `src/layouts/auth-layout.tsx`, `src/providers/session-provider.tsx`,
  `src/components/confirmation-modal.tsx`, `src/components/palette`, and the
  mounted flag in `src/pages/app/settings/general.tsx`.
- `<Navigate>` in `src/routes/$accountId/app.billing.tsx`, and `return
  redirect(...)` in `src/routes/index.tsx`.
- The `team` route segment, `useDeleteSecondFactor`, and the `ResourceType`
  union in `src/types/api.ts`, which only feeds documentation links.

## Checklists

Most registration points are not checked by the compiler, so walk the list.

**Add an attribute**

1. `src/types/<resource>.ts`: `<Resource>Attributes` and
   `<Resource>AttributeDescriptions`.
2. `src/lib/<resource>.ts`: `<resource>AttributeTypeSchema`, or its `Omit`.
3. If writable: `BaseShape` in the schema, a field in `form/fields.tsx`, then
   `include`, the step's `fields` and `defaultValues` or `values` in each form.
4. The details page, and a column if the list needs one.
5. The demo serializer, validation and seed.

**Add a list filter**: `<Resource>Filters` in `src/types`, the route's
`validateSearch`, the query string in `src/keygen/<resource>/list.ts`, a
control in `filter-bar.tsx`, and the demo list handler.

**Add an action**: `src/keygen/<resource>/<verb>.ts` and its `index.ts`
export, a `use<Verb><Resource>(id)` hook, a key in the page's `open` object, a
`Can`-gated trigger in both header menus, a `ConfirmationModal`, toasts, and a
`mockRoute`.

**Add a resource**: every layer in [layout](#layout), copying entitlements
(the smallest) and licenses. Then register it: `AnyResource` in
`src/types/api.ts`, the namespaces in `src/keygen/index.ts`,
`src/schemas/index.ts` and `src/pages/app/index.ts`, `VIEWS` in
`src/lib/views.ts`, `RESOURCE_LINKS` and `NAVIGABLE_TYPES` in
`src/components/resource-link.tsx`, search and palette entries in
`src/lib/search.tsx` and `src/lib/palette.ts`, and the demo handler import and
`SEEDERS` entry.

[keygen-api]: https://github.com/keygen-sh/keygen-api
