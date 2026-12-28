Feature: Example feature

  Scenario: Open Angular App
    When the user navigates to the home page
    Then the user should see "Continue with Google"
    And the user should see 2 cards
    And the user should see "Homeschool App"
    And the user should see "Garden Planner"
    And the "Garden Planner" card button should be disabled
    And the user should see "404 Page"

  Scenario: Unauthenticated user cannot open Garden Planner directly
    When the user navigates to "/garden"
    Then the user should be redirected to the home page

  Scenario: Material Icons font loads reliably
    When the user navigates to the home page
    Then the "Material Icons" font should be loaded
