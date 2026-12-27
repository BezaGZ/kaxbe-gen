<p align="center"><img src="docs/img/portada-en.gif" alt="Kaxbe Gen: one Claude draws on a board with a pencil while another films it" width="100%"></p>

<p align="center"><a href="README.md">Español</a> · <b>English</b></p>

---

**kaxbe-gen** is a skill for Claude. Give it an idea or a manual and it delivers a finished video: script, character, voice, animation, subtitles and music.

You don't need to edit or install video software. You write in the chat and the skill asks for whatever is missing. Its guides are written in Spanish.

## What you can make

| You want | Write something like |
|---|---|
| **A story from one sentence** | "In this town we live on top of a dog." |
| **Absurd bursts** | "Give me five absurd bursts with the same character." |
| **A story in parts, with A or B** | "Make a horror story in parts where people choose A or B." |
| **A story on a topic** | "Tell me in one minute what would happen if the Moon disappeared." |
| **Videos about a system** | "Here is the sales system manual; propose the videos." |
| **Ads** | "Make a 20-second ad for my coffee shop, with the cup spinning in 3D." |
| **Brand presentation** | "Make a presentation video for my brand; here is my logo." |
| **Horror with fabric puppets** | "You live alone and there is a sweater on your clothesline that isn't yours. Horror, in parts." |
| **A story with 3D puppets** | "Use 3D puppets to tell the story of the day the internet went out." |
| **Bring your characters back** | "Use Chepe and Toño in a new story." |
| **A specific style** | "Make a legend in ink wash", "Put it in a 3D world" or "Explain how rain works on a chalkboard." |

## Start from scratch

### 1. Download the skill

Open [`kaxbe-gen.skill`](kaxbe-gen.skill) in this repository and use the download button.

### 2. Upload it to Claude

1. In [claude.ai](https://claude.ai), go to **Settings > Capabilities** and turn on **Code execution and file creation**.
2. In the sidebar, open **Plugins** and choose **Add > Upload plugin**.
3. Upload `kaxbe-gen.skill`. If only `.zip` is accepted, change the extension to `.zip`: it is the same file.

If your sidebar says **Customize**, go to **Customize > Skills > + > Create skill > Upload a skill**.

<details>
<summary>If you use Claude Code on your computer</summary>

```bash
git clone https://github.com/BezaGZ/kaxbe-gen.git
mkdir -p ~/.claude/skills
cp -r kaxbe-gen/kaxbe-gen ~/.claude/skills/
```

You need [Python](https://www.python.org/downloads/), [Node.js](https://nodejs.org) and [FFmpeg](https://ffmpeg.org/download.html). On a Mac with Homebrew: `brew install python node ffmpeg`.

</details>

### 3. Ask for your first video

Open a new chat and write:

> Use kaxbe-gen. Make a story in parts about a street lamp that is afraid of the dark.

### 4. Answer its questions

They come together in one message, and "you decide" is a valid answer. If you already gave a story idea in one sentence, there are [three at most](#say-one-sentence-and-get-the-story); if not:

- Vertical for social media, horizontal for desktop, or both?
- How long should it be? It can be as long as the story needs.
- Do you have a folder with examples, characters or logos?
- How should it look and move? Animated drawing, 3D puppets, fabric puppets, a character in a 3D world, handmade (ink, watercolor, manga, shadow puppets, cut paper, chalkboard or notebook), 3D object, moving letters, diagrams, map or realistic; and the mood: playful, energetic, elegant or serious.
- Whatever is missing for that video: whether you have a character, who the tutorial is for or, in an ad, what you offer, who it is for and what viewers should do. For a brand, what [Present your brand](#present-your-brand) lists.

### 5. Approve the script

It shows you the script and the character before animating. This is the best time to change something, because fixing a sentence takes seconds.

### 6. Get the video and continue the story

You receive the video and its subtitles. Publish it, wait for the votes and come back with:

> A won, make part 2.

The skill reads its folder again and continues with the same character and the same facts. In claude.ai, if you open a new chat, first upload the story `.zip` it gave you; in Claude Code the folder stays on your computer.

## Present your brand

A 30 to 45 second video where your logo is drawn with lines and guides, followed by your name, your colors and what you do. Scenes change on the beat of the music.

<p align="center"><a href="docs/video/marca-en.mp4"><img src="docs/img/marca-en.gif" alt="Kaxbe Gen presentation: the logo is drawn with guides, then come the name, the colors, the styles and the closing" width="100%"></a><br><sub>Made with the skill. Click it to watch with sound.</sub></p>

**1. Put this in a folder:**

- Your logo as an SVG. If you don't have it, ask whoever designed it; a photo or PNG only works if the drawing is simple.
- Your color codes and your font file, if you have them.
- Screenshots of your system with test data, or photos of your product.
- A song you have permission to use. If you don't have one, the skill includes one.

**2. Write:**

> Use kaxbe-gen. Make a presentation video for my brand. It is called ___, it does ___ for ___ and solves ___. End with ___. Here are my logo and my material.

**3. Approve the script.** Check that the name, the facts and the sentences are right.

**4. Approve the scene sheet.** It is a single image with one picture of each scene. Ask for changes here, before the video is made.

**5. Get the video.** Watch it with sound. If you don't like something, say the scene number: "in scene 4, change the sentence".

## Say one sentence and get the story

You don't need a plot. Give the idea in one line and the skill makes up the world, the characters, the secret and the ending.

<p align="center"><img src="docs/img/premisa.jpg" alt="A town built on a giant dog asleep in the sea, its neighbours, a duck that digs and a plate that says Firulais" width="100%"></p>

**1. Write:**

> Use kaxbe-gen. In this town we live on top of a dog.

**2. Answer what is missing.** Three questions at most, and "you decide" is a valid answer:

- Who is the main character? One of yours, one you describe or one it suggests.
- Which accent should the voice have? Neutral, from your country, Puerto Rican, Mexican, Argentine or from Spain.
- One video, or a story in parts where people choose A or B?

If your sentence already says it, it doesn't ask. For example: "With Chepe, a Puerto Rican voice and in parts: the owner of my house is a duck."

**3. Approve the script and the scene images**, or ask for changes.

**4. Get the video** and two ideas for part 2.

**No idea yet?** Write "Use kaxbe-gen. Give me story ideas" and pick one of the six it suggests.

Sentences that work: "we live inside…", "imagine you get home and there is…", "what would happen if…?", "your brother knocks on the door, but he is on the sofa".

## Tell a story with 3D puppets

Full characters that talk, run, get scared, cry and hug, with a golden title and one subtitle word at a time. They work well for anecdotes and humor.

<p align="center"><img src="docs/img/munecos.jpg" alt="Eight 3D puppets: one waves, one is scared, one cries, one runs and one celebrates" width="100%"></p>

There are animals too: dog, cat, duck, hen and frog, as small as a pet or as big as a town.

<p align="center"><img src="docs/img/animales.jpg" alt="A hen, a dog, a cat, a duck and a frog in 3D in front of three houses" width="100%"></p>

You describe the place. Here are some examples:

<p align="center"><img src="docs/img/mundos-en.jpg" alt="Six 3D places: a town on top of a dog, a park at sunset, a room at night, a horror patio, a street drawn in ink and a neighborhood with animals" width="100%"></p>

**1. Write:**

> Use kaxbe-gen. Make a funny story with 3D puppets, vertical, 30 seconds long. It is about ___. The characters are ___ and ___.

**2. Describe them.** For example: "Chepe, with a moustache, a tall quiff and blue pajamas". If you don't, the skill suggests them.

**3. Approve the script and the scene sheet.** Change clothes, hair, faces or places there.

**4. Wait for the video.** On claude.ai, a 30-second video takes about 15 minutes.

## Make a horror story with fabric puppets

Puppets in knitted clothes, in places made of brick and wood, at night and by lamplight. An everyday object starts to go wrong, closer each time, and at the end people vote A or B.

<p align="center"><img src="docs/img/terror.jpg" alt="A red sweater on a clothesline, in a trash can and sitting on a chair at three in the morning; a scared fabric puppet and the options A and B" width="100%"></p>

**1. Write:**

> Use kaxbe-gen. Horror, in parts: you live alone and there is a sweater on your clothesline that isn't yours.

**2. Post part 1** and wait for the votes.

**3. Write:** "A won, make part 2". The story continues from there.

## Bring your characters back

When you approve a character, the skill saves it with its name, its look and its personality. To see it again, exactly the same, in any video, just name it:

> Use kaxbe-gen. Make a new story with Chepe and Toño: they go to their first job interview.

- **To see who is there:** "Which characters do I have saved?"
- **To change one:** "Give Chepe glasses". Finished videos don't change and the previous version is kept.
- **On claude.ai:** every chat starts empty. Keep the `personajes.zip` it gives you and upload it in the new chat.
- **In Claude Code:** they stay in `videos/personajes/`, on your computer.

## Google's Puck voice

The skill uses **Puck**. There are two ways to get it:

- **Automatic, in Claude Code:** create a key at [aistudio.google.com](https://aistudio.google.com) and save it on your computer as the environment variable `GEMINI_API_KEY`. **Never paste the key in the chat or in a file of this repository.**
- **By hand, without a key:** the skill gives you the text, you generate it with Puck in AI Studio and upload the audio. The skill splits it across the scenes.

If you want another accent, say so: the skill looks for a Google voice from that region. If there is none, it offers the closest one.

**Do you like the voice in a video?** Upload the file and write "I want a voice like this one". With the Google key, Gemini listens to it and describes the accent, tone and pace, and the skill looks for a similar one. The accent is an estimate: confirm it by ear.

Until you have Puck, it uses a temporary voice and tells you so.

On the free tier, Google may use what you send to improve its products. Keep that in mind with internal manuals.

## How it picks the animation

You choose how it should look and the skill picks what to make it with. Whatever is needed installs itself the first time.

<p align="center"><img src="docs/img/estilos-en.jpg" alt="Style samples: 3D world, ink wash, watercolor, manga, shadow puppets, cut paper, chalkboard and notebook" width="100%"></p>

| If you choose | It uses | What it adds |
|---|---|---|
| Animated drawing | [GSAP](https://github.com/greensock/gsap-skills) and [LottieFiles](https://github.com/LottieFiles/motion-design-skill) | GSAP moves the character with anticipation, weight and bounce. LottieFiles teaches Claude how long each move lasts and when it slows down |
| Character in a 3D world | [claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) and Three.js | Drawn characters inside a set with a moving camera, ink lines, shadows and a blurred background. It is the slowest one |
| 3D puppets | Three.js and our own puppet | Full characters with hands, eyes, mouth and clothes that talk, run, cry and hug. Also dogs, cats, ducks, hens and frogs, as small as a pet or as big as a town |
| Handmade | Our own filters | Ink wash, watercolor, manga, shadow puppets, cut paper, chalkboard and notebook. The same drawing in another material |
| 3D object | [Three.js](https://github.com/CloudAI-X/threejs-skills) | Products and objects that spin, with light and shadows |
| Letters and shapes, or a map | [Remotion](https://github.com/remotion-dev/skills) and GSAP | Animated text and maps. Remotion also assembles every video |
| Diagrams and charts | [Manim](https://github.com/adithya-s-k/manim_skill) | Processes, charts and concepts built step by step |
| Ad blocks | [HyperFrames](https://github.com/heygen-com/hyperframes) | A catalog of about 450 blocks: logo endings, counters, charts |
| Any of them | [Impeccable](https://github.com/pbakaus/impeccable) | A final review so it doesn't look like a template |

You can also give it a `.json` file from [LottieFiles](https://lottiefiles.com) and it places it in a scene.

On your own computer, Manim and HyperFrames need something extra, only if you use them: Manim needs `brew install cairo pkg-config` on Mac, and HyperFrames needs Node.js 22.19 or newer.

## How it is built

<p align="center"><img src="docs/img/estructura-en.png" alt="You ask, SKILL.md asks questions and writes the script, opens the guide it needs, runs the scripts and delivers the video" width="100%"></p>

```text
kaxbe-gen/              repository
├── kaxbe-gen.skill     what you upload to Claude
├── empaquetar.sh       checks the skill and builds the file above
├── LICENSE             permission to use it (MIT)
├── kaxbe-gen/          the skill itself
│   ├── SKILL.md        main instructions
│   ├── references/     one guide per topic; only the needed one is opened
│   │   └── skills/     GSAP, LottieFiles, Three.js and Manim guides, with their licenses
│   ├── scripts/        create folders, read manuals and build the video
│   └── assets/         Remotion template, 3D world, styles, brand and gestures
└── docs/               images and video for this page
```

When you start a story, the skill creates and reads these folders for you:

```text
videos/personajes/      the ones you can bring back in any video
videos/foco/
├── ejemplos/           put what you like here
├── personaje/          character sheet and drawing
├── serie.md            the plot, what won and what cannot change
├── parte-1/            script, voices and video
└── parte-2/
```

## Common questions

**How long does it take?** Building a 30-second video takes about two minutes, plus the time to write and draw it. The first time adds the installation. A 3D world takes much longer: on claude.ai, with no graphics card, expect about a minute per second of video.

**What is Remotion, and do I have to learn it?** It is the engine that animates the text, the A and B boxes and the transitions. The skill installs and uses it on its own. If it can't be installed, for example because Claude has no network access, the skill uses a simpler engine and tells you. Animated drawings do need Node.js.

**Can it make up facts in an ad?** It shouldn't. It only uses the prices, dates and reviews you give it, and shows them to you to confirm before the final video.

**Does it cost anything?** Animations don't use video credits. GSAP, Three.js, Manim and HyperFrames are free. Remotion is free for individuals and companies of up to 3 employees; larger ones need [its license](https://www.remotion.dev/docs/license). Realistic clips from Kling, Veo or Runway are paid separately and optional.

**How do I update it?** Download the new file, delete the previous version in Claude and upload the new one.

**Can I use it and change it?** Yes, under the [MIT license](LICENSE): use it, modify it and share it, keeping the Kaxbe notice. Parts by other authors have their own license, listed in [ORIGEN.md](kaxbe-gen/references/skills/ORIGEN.md).

**Can I publish these videos?** Yes, but YouTube and TikTok sometimes require you to say that AI was used. The skill tells you what to mark.

---

<p align="center"><sub>Made by Kaxbe</sub></p>
