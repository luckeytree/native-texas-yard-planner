# How to help

Thank you for being here. You can help without writing any code.

## Suggest a plant or fix a fact

Open the **Issues** tab on the project's GitHub page, press **New issue**, and pick **Suggest a plant** or **Fix a fact**. A link to a source we can check helps most. If you've grown the plant, tell us that too.

**Sources we use:** university extension services, the USDA, the US Forest Service, state wildlife and forestry agencies, native plant societies, botanic gardens, the Xerces Society, and published studies.

**Sources we don't use:**
- Copied text. Put facts in your own words.
- The Lady Bird Johnson Wildflower Center's database. It's a wonderful resource, but its terms don't allow collecting from it. Linking to it is fine.
- Nursery pages, unless it's for size or spacing and nothing better exists.
- An AI answer by itself. Open the page it came from and check it yourself.

## Add a plant yourself

Read [Adding a plant](docs/adding-a-plant.md), then open a pull request. That's GitHub's way of sending in a change. If it's new to you, open an issue instead and we'll add the plant. Run this first:

```
node scripts/check_plants.js
```

It finds missing facts, citations that point nowhere, and links to plants we don't have.

## Change the code

1. Open an issue first for anything bigger than a small fix, so nobody does the work twice.
2. Keep it plain. The pages have no framework, and they must work on a phone and with a keyboard.
3. Run the tests for what you touched. `python scripts/run_tests.py map` covers the map, and leaving off the name runs them all. You'll need `pip install playwright pillow` and `playwright install chromium` once. Tests that need plant photos will fail on your computer, because the photos aren't in this project. GitHub adds them and runs every test when you open a pull request.

## Two rules that don't bend

- **Safety facts need a strong source.** If a plant is poisonous, thorny or takes over, the page says so and links to a poison control, veterinary, extension or federal source. If we can't find anything, the page says that. We don't call a plant safe ourselves, though we may repeat what a source like the ASPCA lists.
- **Never put someone's address or real yard in an issue, a test or a screenshot.** That includes yours.

## How we write

Write for someone who has never gardened. Use short words, and say what to do. If you're not sure of a fact, say so.

## Who owns what you send

You keep the rights to your work. By sending it, you agree that others can use it under this project's licenses: MIT for code and drawings, and Creative Commons Attribution 4.0 for plant facts and advice. Both let anyone reuse it, even in something they sell, as long as they follow the credit terms. Only send work that's yours to share.
