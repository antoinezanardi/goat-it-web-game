@seo
Feature: 🔍 Technical SEO

  Scenario: 🔍 Home page has SEO meta tags
    Given the user is on home page
    Then the following meta tags should be present:
      | type     | key               | content                                                                                                                   |
      | name     | description       | Goat It is a deduction game based on unusual facts. Ask the Game Master your questions, investigate, and find the answer. |
      | property | og:title          | Goat It – The game where the answer is guessed                                                                            |
      | property | og:description    | Goat It is a deduction game based on unusual facts. Ask the Game Master your questions, investigate, and find the answer. |
      | property | og:image:alt      | Goat It logo on a dark background, with the tagline: The game where the answer is guessed.                                |
      | name     | twitter:image:alt | Goat It logo on a dark background, with the tagline: The game where the answer is guessed.                                |

  Scenario: 🔍 Game page has SEO meta tags
    Given the user is on game page
    Then the following meta tags should be present:
      | type     | key               | content                                                                                                                     |
      | name     | description       | Ask the Game Master your questions, cross-reference the clues, and find the answer. An unusual fact lies behind every game. |
      | property | og:title          | Goat It – Play                                                                                                              |
      | property | og:description    | Ask the Game Master your questions, cross-reference the clues, and find the answer. An unusual fact lies behind every game. |
      | property | og:image:alt      | Goat It logo on a dark background, with the tagline: The game where the answer is guessed.                                  |
      | name     | twitter:image:alt | Goat It logo on a dark background, with the tagline: The game where the answer is guessed.                                  |

  Scenario: 🖼️ Home page has og:image meta tag
    Given the user is on home page
    Then the meta tag with property "og:image" should be an absolute URL ending with "/staging/og-image.png"

  Scenario: 🖼️ Home page has twitter:image meta tag
    Given the user is on home page
    Then the meta tag with property "twitter:image" should be an absolute URL ending with "/staging/og-image.png"

  Scenario: 🖼️ Game page has og:image meta tag
    Given the user is on game page
    Then the meta tag with property "og:image" should be an absolute URL ending with "/staging/og-image.png"

  Scenario: 🖼️ Game page has twitter:image meta tag
    Given the user is on game page
    Then the meta tag with property "twitter:image" should be an absolute URL ending with "/staging/og-image.png"

  Scenario: 🖼️ Home page og:image returns a valid PNG image
    Given the user is on home page
    Then the og:image should return a valid PNG image at "/staging/og-image.png"

  Scenario: 🖼️ Game page og:image returns a valid PNG image
    Given the user is on game page
    Then the og:image should return a valid PNG image at "/staging/og-image.png"

  Scenario: 🖼️ The favicon link points to the staging favicon
    Given the user is on home page
    Then the favicon link should point to "/staging/favicon.ico"

  Scenario: 🔍 Rules page has SEO meta tags
    Given the user is on rules page
    Then the following meta tags should be present:
      | type     | key               | content                                                                                               |
      | name     | description       | Learn how to play Goat It: the concept, the Game Master's role, how to investigate, and all our tips. |
      | property | og:title          | Goat It – How to play ?                                                                               |
      | property | og:description    | Learn how to play Goat It: the concept, the Game Master's role, how to investigate, and all our tips. |
      | property | og:image:alt      | Goat It logo on a dark background, with the tagline: The game where the answer is guessed.            |
      | name     | twitter:image:alt | Goat It logo on a dark background, with the tagline: The game where the answer is guessed.            |

  Scenario: 🖼️ Rules page has og:image meta tag
    Given the user is on rules page
    Then the meta tag with property "og:image" should be an absolute URL ending with "/staging/og-image.png"

  Scenario: 🖼️ Rules page has twitter:image meta tag
    Given the user is on rules page
    Then the meta tag with property "twitter:image" should be an absolute URL ending with "/staging/og-image.png"

  Scenario: 🖼️ Rules page og:image returns a valid PNG image
    Given the user is on rules page
    Then the og:image should return a valid PNG image at "/staging/og-image.png"

  Scenario: 🔗 Canonical link tag is present on rules page
    Given the user is on rules page
    Then the canonical link should point to the current page

  Scenario: 📋 Schema.org JSON-LD WebPage and WebSite structured data is injected on rules page
    Given the user is on rules page
    Then the page should contain schema.org WebPage and WebSite structured data

  Scenario: 🤖 Robots.txt is served without a disabled sitemap reference
    Given the user is on robots.txt page
    Then the robots.txt response should not reference the sitemap

  Scenario: 🗺️ Sitemap.xml is not served in staging
    Given the user is on sitemap.xml page
    Then the sitemap.xml should not be served

  Scenario: 🔗 Canonical link tag is present on home page
    Given the user is on home page
    Then the canonical link should point to the current page

  Scenario: 🔗 Canonical link tag is present on game page
    Given the user is on game page
    Then the canonical link should point to the current page

  Scenario: 📋 Schema.org JSON-LD WebPage and WebSite structured data is injected on home page
    Given the user is on home page
    Then the page should contain schema.org WebPage and WebSite structured data

  Scenario: 📋 Schema.org JSON-LD WebPage and WebSite structured data is injected on game page
    Given the user is on game page
    Then the page should contain schema.org WebPage and WebSite structured data

  Scenario: 🏢 Schema.org Organization identity is injected on home page
    Given the user is on home page
    Then the page should contain the schema.org Organization identity
    And the schema.org graph should contain a logo image pointing to the staging PWA icon

  Scenario: 🤖 Non-production environment disables crawler permissions
    Given the user is on home page
    Then the home response should expose a non-indexable X-Robots-Tag
    And the user is on robots.txt page
    Then the robots.txt response should disallow crawling
