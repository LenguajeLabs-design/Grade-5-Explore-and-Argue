# Explore & Argue

Explore & Argue is a multimodal research library for multilingual Grade 4–5 learners. The first topic, **Should students have longer recess?**, is designed for Grade 5 learners using a range of English language supports.

## Run the project

Use Node.js 20.19+ or 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Use `npm run build` to type-check and produce a static build in `dist/`. Use `npm run preview` to check the production build locally.

## How the app is organized

- `src/content/topics.json` defines topic cards, themes, availability, and cover images. Ready topics open the seven sections: Explore, Vocabulary, Read, Watch, Investigate, Discuss, and Write.
- `src/content/sets/recess.json` is the starter text set. It includes R01–R12 and the source names, links, dates, and content classifications shown to students.
- `src/content.ts` defines the resource schema and loads JSON sets. `src/topic.tsx` draws the resources using shared components. `src/notebook.tsx` handles evidence notes, filtering, export, and printing.
- Photos in `public/images` are generated illustrative images. The picture induction labels its image accordingly. Watch opens the publisher’s page on demand. The app does not load third-party video players or remotely hosted fonts.
- The app stores notes, preferences, poll responses, and writing in local browser storage. Student accounts, analytics, and a backend are unnecessary. Notes can be exported as plain text or printed. Browser voice support depends on the device and its available voices. Class survey entries are aggregate counts.

## Add or replace curriculum content

1. Add or edit the catalogue entry in `src/content/topics.json`. Use a unique topic ID, a descriptive image with alt text, and the desired theme. Leave `status` as `soon` while preparing the text set.
2. Add a JSON file under `src/content/sets/`. Use the same `topicId` for every resource in a set and globally unique resource IDs. Choose a resource `type` and a `section` based on the recess set. Include objectives, relevant vocabulary and activities, and the source attribution and date wherever available.
3. For each reading, provide `entering`, `emerging`, and `extended` paragraph arrays. Add optional companion summaries under `zh-Hans`, `ko`, and `de`. Refer to these as instructional supports. They are not validated WIDA reading levels. Keep the same question and analytical goal across supports.
4. Distinguish original extracts from research-informed adaptations, teacher-created material, fictional perspectives, and student-generated evidence. Check the original links and dates when adding or changing a resource. Provide a transcript link wherever the video publisher supplies one.
5. Change the topic to `ready` and run `npm run build`. Check the reading supports, source links, evidence notebook, and print views. The recess classroom texts and translations are starter material for teacher review.

The reading activities focus on reasons and evidence (RI.5.8), perspectives (RI.5.6), and combining information (RI.5.9). Structured talk and an optional paragraph organizer move students from reading into Writing Workshop (SL.5.1 and W.5.1). The site uses a supported practice topic for those skills.
