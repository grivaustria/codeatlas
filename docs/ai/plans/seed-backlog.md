# Seed backlog

> **Status:** Approved · **Date:** 2026-11-30 · **Owner:** repo owner

Content to load in Phase 2 (FR-LIB-09, D-11, R-01). Two sources, treated differently:

1. **Personal projects** — real source may be imported (the owner's own code). Import with its tests where they exist; generalise props and names while importing.
2. **Work-derived patterns** — **never copied.** Only the generic idea is listed here; each asset is written from scratch with neutral names and examples, then checked with `npm run check:leaks`. No names, paths, endpoints or domain terms from the original code.

Pages and route components are not imported as-is; extract the reusable part (layout, pattern) instead.

## 1. Personal projects (import candidates)

### portfolio-website (202)

| Asset | Type | Source |
|---|---|---|
| `SitePreview` | component | `src/components/config/section-previews.tsx` |
| `Detail` | component | `src/components/overlays/certification-viewer.tsx` |
| `Detail` | component | `src/components/overlays/project-entry.tsx` |
| `ActivityTab` | component | `src/components/config/activity-tab.tsx` |
| `FileName` | component | `src/components/config/change-list.tsx` |
| `ChoiceLabel` | component | `src/components/config/change-list.tsx` |
| `ValueText` | component | `src/components/config/change-list.tsx` |
| `ChangeList` | component | `src/components/config/change-list.tsx` |
| `CreateSummary` | component | `src/components/config/change-list.tsx` |
| `ConfigPage` | component | `src/components/config/config-page.tsx` |
| `ProfilePreview` | component | `src/components/config/config-previews.tsx` |
| `SkillCategoryPreview` | component | `src/components/config/config-previews.tsx` |
| `TechnologyPreview` | component | `src/components/config/config-previews.tsx` |
| `ProjectPreview` | component | `src/components/config/config-previews.tsx` |
| `EngineeringStationPreview` | component | `src/components/config/config-previews.tsx` |
| `MilestonePreview` | component | `src/components/config/config-previews.tsx` |
| `CertificationPreview` | component | `src/components/config/config-previews.tsx` |
| `CertificationGroupPreview` | component | `src/components/config/config-previews.tsx` |
| `SiteSectionPreview` | component | `src/components/config/config-previews.tsx` |
| `ConfigSection` | component | `src/components/config/config-section.tsx` |
| `Button` | component | `src/components/config/config-ui.tsx` |
| `ErrorNote` | component | `src/components/config/config-ui.tsx` |
| `Badge` | component | `src/components/config/config-ui.tsx` |
| `OrderButtons` | component | `src/components/config/field-controls.tsx` |
| `StringsControl` | component | `src/components/config/field-controls.tsx` |
| `RowCell` | component | `src/components/config/field-controls.tsx` |
| `RowsControl` | component | `src/components/config/field-controls.tsx` |
| `ReferenceControl` | component | `src/components/config/field-controls.tsx` |
| `FieldControl` | component | `src/components/config/field-controls.tsx` |
| `LeaveDialog` | component | `src/components/config/leave-dialog.tsx` |
| `MediaThumb` | component | `src/components/config/media-browser.tsx` |
| `UploadBox` | component | `src/components/config/media-browser.tsx` |
| `MediaGrid` | component | `src/components/config/media-browser.tsx` |
| `ChosenFile` | component | `src/components/config/media-picker.tsx` |
| `MediaPicker` | component | `src/components/config/media-picker.tsx` |
| `AssetEditor` | component | `src/components/config/media-tab.tsx` |
| `MediaTab` | component | `src/components/config/media-tab.tsx` |
| `Pager` | component | `src/components/config/pager.tsx` |
| `Note` | component | `src/components/config/preview-views.tsx` |
| `FakeLink` | component | `src/components/config/preview-views.tsx` |
| `Chips` | component | `src/components/config/preview-views.tsx` |
| `Empty` | component | `src/components/config/preview-views.tsx` |
| `ResumeMenuView` | component | `src/components/config/preview-views.tsx` |
| `ProfileView` | component | `src/components/config/preview-views.tsx` |
| `SkillCategoryView` | component | `src/components/config/preview-views.tsx` |
| `ProjectView` | component | `src/components/config/preview-views.tsx` |
| `StationView` | component | `src/components/config/preview-views.tsx` |
| `MilestoneView` | component | `src/components/config/preview-views.tsx` |
| `CertificationsView` | component | `src/components/config/preview-views.tsx` |
| `RailView` | component | `src/components/config/preview-views.tsx` |
| `ProfileTab` | component | `src/components/config/profile-tab.tsx` |
| `ResourceEditor` | component | `src/components/config/resource-editor.tsx` |
| `FilterSelect` | component | `src/components/config/resource-tab.tsx` |
| `EditorPanel` | component | `src/components/config/resource-tab.tsx` |
| `ResourceTab` | component | `src/components/config/resource-tab.tsx` |
| `SiteSummaryPreview` | component | `src/components/config/section-previews.tsx` |
| `SidePanel` | component | `src/components/config/side-panel.tsx` |
| `TechnologyPicker` | component | `src/components/config/technology-picker.tsx` |
| `CertificateCabinet` | component | `src/components/objects/certificate-cabinet.tsx` |
| `CertificateDisplay` | component | `src/components/objects/certificate-display.tsx` |
| `Facility` | component | `src/components/objects/facility.tsx` |
| `Lighting` | component | `src/components/objects/lighting.tsx` |
| `Particles` | component | `src/components/objects/particles.tsx` |
| `Portal` | component | `src/components/objects/portal.tsx` |
| `ProjectDisplay` | component | `src/components/objects/project-display.tsx` |
| `ServerRackRow` | component | `src/components/objects/server-rack.tsx` |
| `TechnologyCore` | component | `src/components/objects/technology-core.tsx` |
| `Monitor` | component | `src/components/objects/workstation.tsx` |
| `Chair` | component | `src/components/objects/workstation.tsx` |
| `Workstation` | component | `src/components/objects/workstation.tsx` |
| `AboutOverlay` | component | `src/components/overlays/about-overlay.tsx` |
| `TypePlaceholder` | component | `src/components/overlays/certification-card.tsx` |
| `CertificationCard` | component | `src/components/overlays/certification-card.tsx` |
| `CertificationGrid` | component | `src/components/overlays/certification-card.tsx` |
| `CertificationViewer` | component | `src/components/overlays/certification-viewer.tsx` |
| `CertificationsOverlay` | component | `src/components/overlays/certifications-overlay.tsx` |
| `ContactOverlay` | component | `src/components/overlays/contact-overlay.tsx` |
| `EngineeringOverlay` | component | `src/components/overlays/engineering-overlay.tsx` |
| `ExperienceOverlay` | component | `src/components/overlays/experience-overlay.tsx` |
| `HeroOverlay` | component | `src/components/overlays/hero-overlay.tsx` |
| `ImageViewer` | component | `src/components/overlays/image-viewer.tsx` |
| `MilestoneEntries` | component | `src/components/overlays/journey-entries.tsx` |
| `OverlaySection` | component | `src/components/overlays/overlay-section.tsx` |
| `PdfThumbnail` | component | `src/components/overlays/pdf-thumbnail.tsx` |
| `PdfViewer` | component | `src/components/overlays/pdf-viewer.tsx` |
| `ProjectEntry` | component | `src/components/overlays/project-entry.tsx` |
| `ProjectsOverlay` | component | `src/components/overlays/projects-overlay.tsx` |
| `SkillsOverlay` | component | `src/components/overlays/skills-overlay.tsx` |
| `ToolbarButton` | component | `src/components/overlays/viewer-toolbar.tsx` |
| `Toolbar` | component | `src/components/overlays/viewer-toolbar.tsx` |
| `ToolbarDivider` | component | `src/components/overlays/viewer-toolbar.tsx` |
| `ZoomControls` | component | `src/components/overlays/viewer-toolbar.tsx` |
| `FileActions` | component | `src/components/overlays/viewer-toolbar.tsx` |
| `CameraRig` | component | `src/components/portfolio/camera-rig.tsx` |
| `CustomCursor` | component | `src/components/portfolio/custom-cursor.tsx` |
| `ExperienceCanvas` | component | `src/components/portfolio/experience-canvas.tsx` |
| `LoadingScreen` | component | `src/components/portfolio/loading-screen.tsx` |
| `PortfolioExperience` | component | `src/components/portfolio/portfolio-experience.tsx` |
| `Zone` | component | `src/components/portfolio/scene-manager.tsx` |
| `SceneManager` | component | `src/components/portfolio/scene-manager.tsx` |
| `ScrollController` | component | `src/components/portfolio/scroll-controller.tsx` |
| `SectionNav` | component | `src/components/portfolio/section-nav.tsx` |
| `SiteHeader` | component | `src/components/portfolio/site-header.tsx` |
| `StaticFallback` | component | `src/components/portfolio/static-fallback.tsx` |
| `UnlockDialog` | component | `src/components/portfolio/unlock-dialog.tsx` |
| `ArrivalScene` | component | `src/components/scenes/arrival-scene.tsx` |
| `CertificationScene` | component | `src/components/scenes/certification-scene.tsx` |
| `ContactScene` | component | `src/components/scenes/contact-scene.tsx` |
| `EngineeringScene` | component | `src/components/scenes/engineering-scene.tsx` |
| `ExperienceScene` | component | `src/components/scenes/experience-scene.tsx` |
| `ProjectsScene` | component | `src/components/scenes/projects-scene.tsx` |
| `TechnologyScene` | component | `src/components/scenes/technology-scene.tsx` |
| `WorkspaceScene` | component | `src/components/scenes/workspace-scene.tsx` |
| `ErrorLayout` | component | `src/components/ui/error-pages.tsx` |
| `NotFoundPage` | component | `src/components/ui/error-pages.tsx` |
| `ErrorPage` | component | `src/components/ui/error-pages.tsx` |
| `Panel` | component | `src/components/ui/overlay-primitives.tsx` |
| `Eyebrow` | component | `src/components/ui/overlay-primitives.tsx` |
| `Heading` | component | `src/components/ui/overlay-primitives.tsx` |
| `Chip` | component | `src/components/ui/overlay-primitives.tsx` |
| `BrandIcon` | component | `src/components/ui/overlay-primitives.tsx` |
| `ActionLink` | component | `src/components/ui/overlay-primitives.tsx` |
| `ResumeMenu` | component | `src/components/ui/resume-menu.tsx` |
| `SiteLogo` | component | `src/components/ui/site-logo.tsx` |
| `useReferenceOptions` | hook | `src/components/config/reference-options.ts` |
| `useDebounced` | hook | `src/components/config/use-debounced.ts` |
| `useScrollLock` | hook | `src/components/overlays/certification-viewer.tsx` |
| `useNearViewport` | hook | `src/components/overlays/pdf-thumbnail.tsx` |
| `useLocalCopy` | hook | `src/components/overlays/pdf-viewer.tsx` |
| `useZoom` | hook | `src/components/overlays/viewer-zoom.ts` |
| `useCameraAnimation` | hook | `src/hooks/use-camera-animation.ts` |
| `useDialog` | hook | `src/hooks/use-dialog.ts` |
| `useFullscreen` | hook | `src/hooks/use-fullscreen.ts` |
| `useMediaPreferences` | hook | `src/hooks/use-media-preferences.ts` |
| `useScrollProgress` | hook | `src/hooks/use-scroll-progress.ts` |
| `useSmoothScroll` | hook | `src/hooks/use-smooth-scroll.ts` |
| `useImmersive` | hook | `src/store/use-experience-store.ts` |
| `texts` | helper | `src/components/config/config-previews.tsx` |
| `texts` | helper | `src/components/config/spec-helpers.tsx` |
| `pretty` | helper | `src/components/config/activity-tab.tsx` |
| `validity` | helper | `src/components/config/certification-specs.tsx` |
| `formatDateTime` | helper | `src/components/config/config-format.ts` |
| `techNames` | helper | `src/components/config/config-previews.tsx` |
| `rows` | helper | `src/components/config/config-previews.tsx` |
| `precisionOf` | helper | `src/components/config/config-previews.tsx` |
| `optional` | helper | `src/components/config/config-previews.tsx` |
| `isConfigSection` | helper | `src/components/config/config-sections.ts` |
| `move` | helper | `src/components/config/field-controls.tsx` |
| `clip` | helper | `src/components/config/field-diff.ts` |
| `describeValue` | helper | `src/components/config/field-diff.ts` |
| `normalize` | helper | `src/components/config/field-diff.ts` |
| `same` | helper | `src/components/config/field-diff.ts` |
| `isBlank` | helper | `src/components/config/field-diff.ts` |
| `diffValues` | helper | `src/components/config/field-diff.ts` |
| `validateField` | helper | `src/components/config/field-specs.ts` |
| `str` | helper | `src/components/config/field-specs.ts` |
| `num` | helper | `src/components/config/field-specs.ts` |
| `bool` | helper | `src/components/config/field-specs.ts` |
| `nullable` | helper | `src/components/config/field-specs.ts` |
| `placeholderFor` | helper | `src/components/config/field-specs.ts` |
| `checkFile` | helper | `src/components/config/media-browser.tsx` |
| `fileFacts` | helper | `src/components/config/media-picker.tsx` |
| `toForm` | helper | `src/components/config/profile-tab.tsx` |
| `toInput` | helper | `src/components/config/profile-tab.tsx` |
| `nextSort` | helper | `src/components/config/resource-tab.tsx` |
| `uids` | helper | `src/components/config/spec-helpers.tsx` |
| `published` | helper | `src/components/config/spec-helpers.tsx` |
| `slugify` | helper | `src/components/config/technology-picker.tsx` |
| `ramp` | helper | `src/components/objects/materials.ts` |
| `scatter` | helper | `src/components/objects/particles.tsx` |
| `downloadName` | helper | `src/components/overlays/certification-viewer.tsx` |
| `loadPdfJs` | helper | `src/components/overlays/pdf-thumbnail.tsx` |
| `viewerUrl` | helper | `src/components/overlays/pdf-viewer.tsx` |
| `zoneOf` | helper | `src/components/portfolio/custom-cursor.tsx` |
| `messageFor` | helper | `src/components/portfolio/unlock-dialog.tsx` |
| `scatterMotes` | helper | `src/components/scenes/certification-scene.tsx` |
| `markerPositions` | helper | `src/components/scenes/experience-scene.tsx` |
| `gallerySlots` | helper | `src/components/scenes/projects-scene.tsx` |
| `sectionHeightVh` | helper | `src/config/sections.ts` |
| `sectionAt` | helper | `src/config/sections.ts` |
| `isSectionId` | helper | `src/config/sections.ts` |
| `sectionById` | helper | `src/config/sections.ts` |
| `cert` | helper | `src/content/certifications.ts` |
| `flattenCertifications` | helper | `src/content/certifications.ts` |
| `matchesSearch` | helper | `src/content/certifications.ts` |
| `countCertifications` | helper | `src/content/certifications.ts` |
| `certificateAlt` | helper | `src/content/certifications.ts` |
| `parts` | helper | `src/content/dates.ts` |
| `formatDate` | helper | `src/content/dates.ts` |
| `formatPeriod` | helper | `src/content/dates.ts` |
| `daysBetween` | helper | `src/content/dates.ts` |
| `monthsBetween` | helper | `src/content/dates.ts` |
| `formatDuration` | helper | `src/content/dates.ts` |
| `formatPeriodWithDuration` | helper | `src/content/dates.ts` |
| `isExpired` | helper | `src/content/dates.ts` |
| `easeInOutCubic` | helper | `src/hooks/use-camera-animation.ts` |
| `poseToProxy` | helper | `src/store/rig-state.ts` |
| `publishProgress` | helper | `src/store/rig-state.ts` |
| `subscribeProgress` | helper | `src/store/rig-state.ts` |
| `resetChannels` | helper | `src/store/rig-state.ts` |
| `detectWebgl` | helper | `src/store/use-experience-store.ts` |
| `matches` | helper | `src/store/use-experience-store.ts` |

### recipe-book (81)

| Asset | Type | Source |
|---|---|---|
| `LinkButton` | component | `src/routes/auth/login.route.tsx` |
| `DeleteRecipe` | component | `src/component/modal/delete-recipe/revamp/delete-recipe.component.tsx` |
| `DeleteRecipe` | component | `src/component/modal/delete-recipe/delete-recipe.component.tsx` |
| `ViewRecipe` | component | `src/component/modal/view-recipe/revamp/view-recipe.component.tsx` |
| `ViewRecipe` | component | `src/component/modal/view-recipe/view-recipe.component.tsx` |
| `PublicRoute` | component | `src/App.tsx` |
| `ProtectedRoute` | component | `src/App.tsx` |
| `App` | component | `src/App.tsx` |
| `SVGLogout` | component | `src/assets/svg.asset.tsx` |
| `SVGBurger` | component | `src/assets/svg.asset.tsx` |
| `SVGClose` | component | `src/assets/svg.asset.tsx` |
| `Transition` | component | `src/component/action-modal/action-modal.component.tsx` |
| `DialogSlide` | component | `src/component/action-modal/action-modal.component.tsx` |
| `AppDrawer` | component | `src/component/app-drawer/app-drawer.component.tsx` |
| `AppLoadingScreen` | component | `src/component/app-loading-screen/app-loading-screen.component.tsx` |
| `AuthUser` | component | `src/component/auth-user/auth-user.component.tsx` |
| `ActionButton` | component | `src/component/button/Button.tsx` |
| `CardAdd` | component | `src/component/card-add-recipe/card-add-recipe.component.tsx` |
| `Card` | component | `src/component/card/card.component.tsx` |
| `GalleryHeader` | component | `src/component/gallery/galler-header/gallery-header.component.tsx` |
| `GalleryModal` | component | `src/component/gallery/gallery-modal/gallery-modal.component.tsx` |
| `IconButton` | component | `src/component/icon-button/IconButton.tsx` |
| `AddEditRecipe` | component | `src/component/modal/add-edit-recipe/add-edit-recipe.component.tsx` |
| `UpdateRecipeForm` | component | `src/component/modal/update-recipe/update-recipe-form.component.tsx` |
| `NoResult` | component | `src/component/no-result/no-result.component.tsx` |
| `ResponsiveFeedback` | component | `src/component/responsive-feedback/responsive-feedback.component.tsx` |
| `SearchBar` | component | `src/component/search-bar/search-bar.component.tsx` |
| `Spinner` | component | `src/component/spinner/spinner.component.tsx` |
| `Tag` | component | `src/component/tag/Tag.tsx` |
| `Title` | component | `src/component/title/title.component.tsx` |
| `UserProvider` | component | `src/context/UserContext.tsx` |
| `Login` | component | `src/routes/auth/login.route.tsx` |
| `SignUp` | component | `src/routes/auth/signup.route.tsx` |
| `useApp` | hook | `src/hooks/useApp.ts` |
| `useSetAuthUser` | hook | `src/hooks/useSetAuthUser.ts` |
| `useToggle` | hook | `src/hooks/useToggle.ts` |
| `useWindowResize` | hook | `src/hooks/useWindowResize.ts` |
| `isValidEmail` | helper | `src/routes/auth/login.route.tsx` |
| `extractMessage` | helper | `src/component/responsive-feedback/responsive-feedback.component.tsx` |
| `buildWalkthroughStorageKey` | helper | `src/hooks/useApp.ts` |
| `ingredientsToMarkdown` | helper | `src/hooks/useRecipeForm.ts` |
| `markdownToIngredients` | helper | `src/hooks/useRecipeForm.ts` |
| `procedureToMarkdown` | helper | `src/hooks/useRecipeForm.ts` |
| `markdownToProcedure` | helper | `src/hooks/useRecipeForm.ts` |
| `getPasswordStrength` | helper | `src/routes/auth/signup.route.tsx` |
| `getStoredRateLimitUntil` | helper | `src/routes/auth/signup.route.tsx` |
| `pickRandomDishByType` | helper | `src/routes/error-page/index.tsx` |
| `getBlobError` | helper | `src/store/helper/query.ts` |
| `GetApiError` | helper | `src/store/helper/query.ts` |
| `refreshToHome` | helper | `src/utils/auth.utils.ts` |
| `refreshToLogin` | helper | `src/utils/auth.utils.ts` |
| `emToNumber` | helper | `src/utils/breakpoints.ts` |
| `breakpointsBetween` | helper | `src/utils/breakpoints.ts` |
| `isValidBreakpoint` | helper | `src/utils/breakpoints.ts` |
| `getBreakpointValue` | helper | `src/utils/breakpoints.ts` |
| `generatedDishImage` | helper | `src/utils/generatedDishImage.ts` |
| `mapAuthUser` | helper | `src/utils/supabase.utils.ts` |
| `buildRecipeMap` | helper | `src/utils/supabase.utils.ts` |
| `isMissingAuthSessionError` | helper | `src/utils/supabase.utils.ts` |
| `getCurrentUser` | helper | `src/utils/supabase.utils.ts` |
| `createIngredientsPayload` | helper | `src/utils/supabase.utils.ts` |
| `createProcedurePayload` | helper | `src/utils/supabase.utils.ts` |
| `sanitizeFilename` | helper | `src/utils/supabase.utils.ts` |
| `getStoragePathFromPublicUrl` | helper | `src/utils/supabase.utils.ts` |
| `createAuthLikeError` | helper | `src/utils/supabase.utils.ts` |
| `isExistingUserSignupResponse` | helper | `src/utils/supabase.utils.ts` |
| `getAuthErrorCode` | helper | `src/utils/supabase.utils.ts` |
| `getCurrentAuthUser` | helper | `src/utils/supabase.utils.ts` |
| `validateDishImageFile` | helper | `src/utils/supabase.utils.ts` |
| `uploadDishImageToSupabase` | helper | `src/utils/supabase.utils.ts` |
| `deleteDishImageFromSupabase` | helper | `src/utils/supabase.utils.ts` |
| `authCreateUserEmailPassword` | helper | `src/utils/supabase.utils.ts` |
| `loginUserEmailPassword` | helper | `src/utils/supabase.utils.ts` |
| `signInWithGoogle` | helper | `src/utils/supabase.utils.ts` |
| `logOutUser` | helper | `src/utils/supabase.utils.ts` |
| `getRecipesFromSupabase` | helper | `src/utils/supabase.utils.ts` |
| `getCurrentUserDataFromSupabase` | helper | `src/utils/supabase.utils.ts` |
| `addRecipeToSupabase` | helper | `src/utils/supabase.utils.ts` |
| `updateRecipeInSupabase` | helper | `src/utils/supabase.utils.ts` |
| `deleteRecipeFromSupabase` | helper | `src/utils/supabase.utils.ts` |
| `isSupabaseAuthError` | helper | `src/utils/supabase.utils.ts` |

### personal-react (18)

| Asset | Type | Source |
|---|---|---|
| `Anchor` | component | `src/components/anchor/anchor.component.jsx` |
| `App` | component | `src/App.jsx` |
| `Certification` | component | `src/components/certification/certification.component.jsx` |
| `ContactInfo` | component | `src/components/contact-info/contact-info.component.jsx` |
| `ContactInfoALT` | component | `src/components/contact-info/contact-infoALT.component.jsx` |
| `EmailForm` | component | `src/components/form-email/form-email.component.jsx` |
| `Header` | component | `src/components/header/header.component.jsx` |
| `Headline` | component | `src/components/headline/headline.component.jsx` |
| `LineBarChart` | component | `src/components/line-bar/line-bar.component.jsx` |
| `Navigation` | component | `src/components/navigation/navigation.component.jsx` |
| `PageTransition` | component | `src/components/page-transition/page-transition.component.jsx` |
| `SkillProficiency` | component | `src/components/skill-proficiency/skill-proficiency.component.jsx` |
| `WorkTimeline` | component | `src/components/work-timeline/work-timeline.component.jsx` |
| `About` | component | `src/routes/about/about.component.jsx` |
| `Contact` | component | `src/routes/contact/contact.component.jsx` |
| `Home` | component | `src/routes/home/home.component.jsx` |
| `Navbar` | component | `src/routes/navbar/navbar.component.jsx` |
| `Portfolio` | component | `src/routes/portfolio/portfolio.component.jsx` |

### rms (1)

| Asset | Type | Source |
|---|---|---|
| `App` | component | `client/src/App.tsx` |

## 2. Work-derived patterns (write from scratch, generic)

| Pattern to write | Type | Notes |
|---|---|---|
| CRUD dialog set: create / edit / view / archive / restore | component | one generic set driven by a field schema, replacing per-module copies |
| Form field with label, hint and error | component | RHF + Zod |
| Server-paged data table with search, sort, filters | component | URL-synced params |
| Searchable picker (single and multi) with recent picks | component | infinite query, debounce |
| Status pill / badge driven by a status map | component | tokens only |
| Confirm dialog with async action and pending state | component | |
| Range pagination with page-size select | component | |
| Empty / loading / error state views | component | |
| File upload with type and size checks and a file list | component | |
| Toolbar with search, add and restore actions | component | |
| Print button and printable layout wrapper | component | |
| Tabs synced to the URL | component | |
| Record to form-state mapper (and back to request) | helper | typed, one per resource |
| Row id getter for tables | helper | |
| Option label / option list builders for selects | helper | |
| Same-option equality for pickers | helper | |
| Date-key, ISO-date and date-input converters | helper | timezone-safe |
| Weekday range expansion and weekday labels | helper | |
| Pluralize, initials, safe number parsing | helper | |
| CSV builder and download | helper | |
| File type / size formatting and blob conversion | helper | |
| Deep value comparison for dirty checks | helper | |
| Block-reason helpers ("why is this action disabled") | helper | |
| Module/route tree from a flat list | helper | |
| useDebouncedValue, useLocalFlag, useDialog | hook | foundation versions exist |
| Permission check hook (`can(action)` from the signed-in role) | hook | generic |
| useUpdateSearchParams (merge, never wipe) | hook | |
| Paged query options and picker query options | snippet | TanStack Query |
| try/catch mutation wrapper with toast | snippet | |
| API module 5-file split | snippet | template |
