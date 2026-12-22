# Contributing

`main` is the public branch. `initial_version` is where finished work is collected. `prod` is old and will be retired. Do not push straight to `main`, `initial_version`, or `prod`. Those branches only accept pull requests, and every pull request needs the repository owner's approval before it can merge.

## Open a change

1. Start from the latest `main`.
2. Create a branch with a short name, for example `fix-boccardo-palms`.
3. Keep the change small. One building, one ground fix, or one bug.
4. Run the site locally and look at the place you changed.
5. Open a pull request into `main`.
6. Fill in the pull request form. Attach a screenshot of the place before and after when the change is visual.

## Pull request form

```md
## What changed

## What I tested

## What I did not test

- [ ] The page loads with no console errors
- [ ] The changed place looks right in the world
- [ ] Screenshots are attached, if the change is visual
```

## What stays out

Reference photos stay out of the game and out of the pull request. Do not commit `data-images/`, `.env` files, or local notes. Keep the OpenStreetMap credit on the page.

This project is unofficial. Do not add the university seal or official logos.
