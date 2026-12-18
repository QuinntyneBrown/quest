# Quest design system

Open [the catalog](index.html) in Chromium. Use the theme switch or press T. Each component includes the mock markup and links to the screens that use it. Specimens are isolated examples. Actions stay inside the example.

## Source files

- [CSS roles](tokens/tokens.css) and [DTCG export](tokens/tokens.json)
- [Component styles](assets/components.css) and [contrast pairs](tokens/contrast-pairs.json)
- [Mock inventory](../mocks/README.md) and [fonts](../mocks/assets/fonts/)

## Drift and corrections

| Source | Finding | Resolution |
| --- | --- | --- |
| Primary action | Lime against the stone canvas gave 1.09 to 1 | Keep the fill and outline with the accent foreground role. |
| Secondary copy | Subtle text on hover dropped to 4.01 in light and 4.46 in dark | Use the muted foreground for subtle and disabled text in both themes. Keep disabled button text opaque. |
| Cockpit dialogs | Destructive button lettering used a literal | Give that ink its own role. |
| Live readings | Translucent panels depend on scenery | Check the brightest case over white, including the hover layer. Reserve 3 to 1 for large labels and graphical marks. |
| Mock CSS | Styles and tokens were local to the mocks | The two original paths import the catalog files. The original bundled fonts remain shared. |
| Toast icons | Seven icon and inverse surface combinations fell below 3 to 1 | Use separate toast roles and the inverse text colour for keyboard focus. |

## Verification

Reviewed the catalog index, route card, race, segment panel and color at 360 and 1280 px in light and dark. The 110 source mocks and 123 catalog pages passed their structural checks. All 354 contrast checks passed across the two themes. All ten filled intensity colours were sampled from the maximum intensity mock.

Run the extraction skill’s check_design_system.py against this directory, check_contrast.py against tokens/tokens.css and the mock checker against ../mocks. Regenerate the DTCG file with tokens_to_json.py after changing the CSS.

## Foundations

| Page | Use |
| --- | --- |
| [Color](foundations/color.html) | Use lime for the next action. Label each segment and hatch Work. For translucent panels, check readings over white scenery, where dark panels are brightest. |
| [Typography](foundations/typography.html) | Inter carries instructions and names. Barlow Condensed carries the numbers a rider reads at arm’s length. Keep units smaller than values. |
| [Spacing](foundations/spacing.html) | Start with 4 px steps. Use 12 px inside compact controls, 16 px for stacks and 24 px around a card. |
| [Layout](foundations/layout.html) | Begin with four columns, 16 px gutters and margins. At 48 rem use eight columns, 24 px gutters and 32 px margins. At 64 rem use twelve columns, 32 px gutters and 48 px margins. |
| [Elevation](foundations/elevation.html) | Reserve the tallest shadows for overlays. Keep notices above the dialog and its backdrop. The cockpit uses one inset edge over a translucent panel. |
| [Shape](foundations/shape.html) | Use small radii for fields, medium corners for buttons and rounded panels for the cockpit. Full rounding identifies pills and circular controls. |
| [Motion](foundations/motion.html) | Use fast feedback for a press and an entrance for an incoming interval. With reduced motion, show the final state immediately and retain the written cue. |
| [Iconography](foundations/iconography.html) | Use the inline SVG from the source. Keep the segment name beside the symbol. Give an icon-only control an accessible name. |
| [Theming](foundations/theming.html) | Set data-theme on the document element. Light is the default. Dark overrides semantic roles. The cockpit keeps its own surface and foreground in both. The DTCG export stores alternate values in extensions. |
| [Responsive](foundations/responsive.html) | Check portrait phone and tablet, 1194 × 834 landscape and desktops from 1024 px. At 40 rem compact groups can widen. Grid changes follow at 48 and 64 rem. |
| [Accessibility](foundations/accessibility.html) | L2-026 and L2-027 require keyboard access, visible focus and 44 × 44 px targets. Use 4.5 to 1 for ordinary text, 3 to 1 for large text and meaningful graphical marks. Pair hue with words or shape. |
| [Content](foundations/content.html) | Use sentence case and direct verbs. Resistance is what the bike reports. Target resistance is the requested level. Output is measured in kJ. Explain what the rider can still do after an error. |

## Components

| Page | Use |
| --- | --- |
| [Actions bar](components/actions-bar.html) | Put the next ride beside Done. Let actions wrap before labels truncate. |
| [Add video](components/add-video.html) | Accept one video or playlist link. Keep the pasted link available for correction. |
| [Alert](components/alert.html) | Explain the problem and the recovery action. Reserve an assertive announcement for a new urgent failure. |
| [App header](components/app-header.html) | Keep Routes, Ride history and Playlist in order. Identify the current destination and active rider. |
| [Back link](components/back-link.html) | Name the parent screen so a rider can predict where the link leads. |
| [Backdrop](components/backdrop.html) | Separate the focused dialog from the inert screen. Keep a visible close action inside the dialog. |
| [Banner](components/banner.html) | Explain why pairing is unavailable. Name the supported browsers. |
| [Best](components/best.html) | Pair the highest work energy with its date and kJ unit. Keep total output separate. |
| [Big count](components/big-count.html) | Show the remaining count in the centre of the scene. Announce the start once. |
| [Bike status](components/bike-status.html) | Pair the advertised bike name with its connection state. Keep resistance and cadence labelled separately. |
| [Bluetooth status](components/ble.html) | Spell out the link state alongside the indicator. Reserve space for reconnecting. |
| [Browser picker](components/bt-chooser.html) | Use this drawing to explain the browser picker. The browser owns selection and cancellation. |
| [Button](components/btn.html) | Lead with a verb. Reserve lime for the primary action and name the consequence of destructive actions. |
| [Btn round](components/btn-round.html) | Keep a full touch target around the glyph. Name the action for screen reader users. |
| [Chip](components/chip.html) | Show which route filters history. Preserve a way back to All routes. |
| [Choice bar](components/choice-bar.html) | Repeat the selected appearance in words beside the action that confirms it. |
| [Close](components/close.html) | Name the item being dismissed. Return focus to the control that opened it. |
| [Cluster](components/cluster.html) | Keep related facts close together and allow complete facts to wrap to a second line. |
| [Cockpit](components/cockpit.html) | Keep time and route progress above the active segment. Leave the centre clear for the scenery. |
| [Cockpit panel](components/cockpit-panel.html) | Group live readings over the scene on a dark translucent surface. Preserve contrast over bright skies. |
| [Confetti](components/confetti.html) | Celebrate a best briefly. Omit the effect under reduced motion and retain the written result. |
| [Container](components/container.html) | Align the header with page content and stop expansion at the reading boundary. |
| [Countdown badge](components/countdown-badge.html) | Show the last seconds beside the upcoming change. Keep the next segment label visible. |
| [Countdown ring](components/countdown-ring.html) | Represent time remaining with digits inside the shrinking ring. Keep the digits steady. |
| [Cue](components/cue.html) | Name the incoming segment and target resistance. Leave ride controls reachable during the cue. |
| [Dialog](components/dialog.html) | Name the decision with a heading. Keep cancel reachable and restore focus on close. |
| [Drain](components/drain.html) | Shorten the bar with time remaining. Keep the textual countdown alongside it. |
| [Empty](components/empty.html) | Name what is missing and offer one way forward. Distinguish a filtered result from an empty device. |
| [Field](components/field.html) | Keep the label above the value. Associate hints and errors with the input. |
| [History](components/history.html) | Keep rides in chronological order with the most recent first. Preserve the route name on every row. |
| [History filter](components/history-filter.html) | Show the selected route and a way to clear it without leaving history. |
| [History row](components/history-row.html) | Lead with the route and date. Align duration and output so repeated rides are easy to compare. |
| [Icon](components/icon.html) | Keep decorative SVGs hidden from assistive technology. Name an icon-only action on its control. |
| [Inline status](components/inline-status.html) | Name the operation in progress and the bike when connecting. Announce completion once. |
| [Input](components/input.html) | Keep typed text after a validation error. Supply a visible associated label and describe the accepted value. |
| [Leaderboard](components/leaderboard.html) | Rank riders by their best on this route. Show the ordinal and identify the current rider in words. |
| [Link action](components/link-action.html) | Name the setting that will change and keep the link beside its current value. |
| [Live stats](components/live-stats.html) | Pair power, cadence and output with W, rpm and kJ respectively. Avoid announcing every tick. |
| [Nav link](components/nav-link.html) | Identify the current screen with aria-current. Keep destination names consistent across pages. |
| [Note inline](components/note-inline.html) | Give one short explanation beside the affected control. Link to the remedy when available. |
| [Number](components/num.html) | Use tabular digits for changing values. Keep the decimal point stable across updates. |
| [Option](components/option.html) | Make the entire illustrated label select its radio. Give each choice a distinct spoken description. |
| [Option grid](components/option-grid.html) | Group alternatives under one legend. Preserve arrow-key selection as the grid reflows. |
| [Page](components/page.html) | Provide the main landmark and one page title. Give the skip link a stable destination. |
| [Page header](components/page-header.html) | Introduce the current task with one heading. Move supporting text below it on narrow screens. |
| [Panel](components/panel.html) | Group related information under a descriptive heading. Keep actions close to their subject. |
| [Personal best](components/pb.html) | Attach the rider’s best to the route and show kJ. Expand the abbreviation for assistive technology. |
| [Picture in picture](components/pip.html) | Keep video controls independent of ride controls. Leave a way to restore the player when hidden. |
| [Pip chip](components/pip-chip.html) | Offer a named way to bring back the hidden video. Keep ride timing visible. |
| [Pip corner top](components/pip-corner-top.html) | Move the player away from live controls. Preserve keyboard access after repositioning. |
| [Place](components/place.html) | Show rank with the number of riders so the ordinal has context. |
| [Playlist](components/playlist.html) | Keep the paste form above the ordered videos. Preserve the order when a save fails. |
| [Power chart](components/power-chart.html) | Plot power against elapsed time. Provide a text alternative with the time range and values. |
| [Preparing](components/preparing.html) | Describe scene preparation and provide a recovery action if the device cannot start it. |
| [Profile](components/profile.html) | Map duration to width and target resistance to height. Hatch Work and keep segment labels available. |
| [Profile axis](components/profile-axis.html) | Align lap boundaries and elapsed times with the resistance bars above them. |
| [Progress](components/progress.html) | Expose the current value when known. Give an indeterminate wait a short status label. |
| [Race](components/race.html) | Pair the signed kJ difference with Ahead or Behind. Show the first-ride state when no best exists. |
| [Resistance](components/resistance.html) | Keep target resistance distinct from the level reported by the bike. Preserve both numbers during a change. |
| [Ride](components/ride.html) | Keep the scene behind the controls. Preserve the dark cockpit in both themes. |
| [Ride clock](components/ride-clock.html) | Distinguish elapsed time from time left. Keep both clocks aligned as digits change. |
| [Ride lap](components/ride-lap.html) | Give the current lap and total beside the route name. Keep the lap readable on a phone. |
| [Ride list](components/ride-list.html) | Pair each earlier ride date with its work energy. Preserve the trend’s reading order. |
| [Ride note](components/ride-note.html) | Explain what can continue offline. Keep a video interruption separate from ride failure. |
| [Ride sheet](components/ride-sheet.html) | Explain which ride functions have stopped and provide the next action before secondary choices. |
| [Ride veil](components/ride-veil.html) | Dim the scene behind the paused state while keeping the sheet legible. |
| [Rider avatar](components/rider-avatar.html) | Use the rider’s initial as a visual cue. Keep the full name beside it. |
| [Rider card](components/rider-card.html) | Make the full card one choice. Distinguish adding a rider from selecting an existing name. |
| [Rider figure](components/rider-figure.html) | Describe the selected appearance in text. Treat the illustration as supporting information. |
| [Rider switch](components/rider-switch.html) | Identify who is riding and provide a single link to change rider. |
| [Riders](components/riders.html) | Keep household choices together and leave Add a rider reachable at the end. |
| [Route card](components/route-card.html) | Lead with the route name and duration. Keep the profile and personal best within the same link. |
| [Route columns](components/route-columns.html) | Group the personal result and household ranking separately. Stack groups in reading order on phones. |
| [Route head](components/route-head.html) | Summarise duration, laps and work intervals before the detailed profile. |
| [Route strip](components/route-strip.html) | Scale segments by duration and mark the current position. Repeat the current kind in the segment panel. |
| [Routes](components/routes.html) | Show a featured route once and keep the remaining cards in a predictable order. |
| [Scenery hero](components/scenery-hero.html) | Pair the landscape with its name. Keep Change scenery readable over the image. |
| [Section label](components/section-label.html) | Use a short heading for the next group. Maintain the page’s heading hierarchy. |
| [Segment legend](components/segment-legend.html) | Match each icon and label to its profile bar. Keep Work hatching visible. |
| [Segment panel](components/segment-panel.html) | Emphasise the active kind and remaining time. Name the next segment separately. |
| [Segment tag](components/segment-tag.html) | Pair the segment icon with Warm-up, Work, Recovery or Cool-down. Preserve the Work hatch. |
| [Setup](components/setup.html) | Group scenery, appearance, playlist and bike status before the start action. |
| [Skeleton](components/skeleton.html) | Reserve space for the incoming content. Hide placeholder shapes from assistive technology. |
| [Skip link](components/skip-link.html) | Reveal on first keyboard focus. Move directly to the main landmark. |
| [Spinner](components/spinner.html) | Pair the spinning mark with a written operation. Keep the status when animation stops. |
| [Stack](components/stack.html) | Separate consecutive fields vertically. Keep each hint nearer to its own field. |
| [Start](components/start.html) | Identify the chosen route beside Start ride. Explain unavailable actions before the rider tries them. |
| [Stat grid](components/stat-grid.html) | Use a definition list for the result. Preserve the label and unit of each value when columns collapse. |
| [Stat tile](components/stat-tile.html) | Keep the metric name, number and unit together. Use the same precision across neighbouring rides. |
| [Summary hero](components/summary-hero.html) | Lead with the outcome and work energy. State whether the ride finished or ended early. |
| [Tag](components/tag.html) | Use a short status label. Expand abbreviations when their meaning depends on the route. |
| [Text caption](components/text-caption.html) | Keep dates and supporting facts close to the value they qualify. |
| [Text muted](components/text-muted.html) | Reduce emphasis for supporting copy while retaining readable contrast. |
| [Thermo](components/thermo.html) | Pair the ten intensity steps with a numeric value and named adjustment controls. Identify the limits. |
| [Toast](components/toast.html) | Announce the outcome once. Explain the consequence of a failed save and offer dismissal. |
| [Toast region](components/toast-region.html) | Group transient notices in a live region. Keep keyboard focus on the rider’s current task. |
| [Trend](components/trend.html) | Identify the personal best on the time series. Supply the same data as a list. |
| [Unit](components/unit.html) | Keep the unit beside the number. Preserve the spelling and case of kJ, W and rpm. |
| [Video row](components/video-row.html) | Keep title and duration together. Provide named reorder and remove actions alongside the drag handle. |
| [Videos](components/videos.html) | Keep the order of playback visible. Announce the new position after a move. |
| [Visually hidden](components/visually-hidden.html) | Preserve a spoken label when the visible group already conveys its purpose visually. |
| [Wordmark](components/wordmark.html) | Keep the Quest name accessible once. Treat the mark and lettering as a single destination. |

## Patterns

| Page | Use |
| --- | --- |
| [Forms](patterns/forms.html) | Accept one video or playlist link. Keep the pasted link available for correction. |
| [Feedback](patterns/feedback.html) | Name the operation in progress and the bike when connecting. Announce completion once. |
| [Empty and error](patterns/empty-and-error.html) | Name what is missing and offer one way forward. Distinguish a filtered result from an empty device. |
| [Navigation](patterns/navigation.html) | Keep Routes, Ride history and Playlist in order. Identify the current destination and active rider. |
| [Dialogs](patterns/dialogs.html) | Name the decision with a heading. Keep cancel reachable and restore focus on close. |
| [Lists](patterns/lists.html) | Rank riders by their best on this route. Show the ordinal and identify the current rider in words. |
| [Notifications](patterns/notifications.html) | Announce the outcome once. Explain the consequence of a failed save and offer dismissal. |
| [Content](patterns/content.html) | Lead with the outcome and work energy. State whether the ride finished or ended early. |
