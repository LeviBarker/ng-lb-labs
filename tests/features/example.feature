Feature: Example feature

  Scenario: Open Angular App
    When the user navigates to the home page
    Then the user should see "Continue with Google"
    And the user should see 2 cards
    And the user should see "Homeschool App"
    And the user should see "Garden Planner"
    And the user should see "Developer Tools"
    And the "Garden Planner" card button should be disabled
    And the user should see "404 Page"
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
