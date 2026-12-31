Feature: Example feature

  Scenario: Open Angular App
    When the user navigates to the home page
    Then the user should see "Continue with Google"
    And the user should see 2 cards
    And the user should see "Homeschool App"
    And the user should see "Garden Planner"
    And the user should see "Developer Tools"
    And the "Garden Planner" card button should be disabled
    And the "Garden Planner" card should show a lock icon and sign-in hint
    And the "Developer Tools" card should not show a lock icon
    And the user should see "404 Page"
    And each lab card should display a Material icon
    And the toolbar should link to the GitHub repository

  Scenario: Open Developer Tools and use Date Converter
    When the user navigates to "/browser-info"
    Then the user should be on "/developer-tools"
    And the user should see "Developer Tools"
    And the user should see "Date Converter"
    And the page should have the Material back button
    When the user enters "1700000000" in the date converter input
    Then the user should see "2023-11-14T22:13:20.000Z"
    When the user clicks the Material back button
    Then the user should be redirected to the home page

  Scenario: Unauthenticated user cannot open Garden Planner directly
    When the user navigates to "/garden"
    Then the user should be redirected to the home page

  Scenario: Material Icons font loads reliably
    When the user navigates to the home page
    Then the "Material Icons" font should be loaded

  Scenario: Open Wood Burning Lab and get guidance by zip code
    When the user navigates to the home page
    Then the user should see "Wood Burning Lab"
    When the user navigates to "/wood-burning"
    Then the user should see "Check Today's Burn Plan"
    And the page should have the Material back button
    When the user mocks weather API responses and requests zip "05401"
    Then the user should see "Burlington, VT 05401 · High Intensity"
    And the user should see "Today's Hourly Burn Guide"

  Scenario: Toolbar hides labs label and toggles light and dark mode
    When the user navigates to the home page with system color scheme "light"
    Then the toolbar should not contain the text "labs"
    And the document color scheme should be "light"
    And the theme toggle button should have aria-label "Switch to dark mode"
    When the user clicks the theme toggle button
    Then the document color scheme should be "dark"
    And the theme toggle button should have aria-label "Switch to light mode"
    When the user reloads the page
    Then the document color scheme should be "dark"
    When the user clicks the theme toggle button
    Then the document color scheme should be "light"
    And the theme toggle button should have aria-label "Switch to dark mode"

  Scenario: Page title and favicon match app branding
    When the user navigates to the home page
    Then the page title should be "Labs"
    And the favicon should match the app icon

  Scenario: Home screen caps width at 650px and filters labs via search
    When the user navigates to the home page
    Then the home container max-width should be "650px"
    When the user searches for "wood" on the home page
    Then the user should see 1 lab card matching "Wood Burning Lab"
    When the user clears the home search
    Then the user should see "Developer Tools"
    And the user should see "Garden Planner"
