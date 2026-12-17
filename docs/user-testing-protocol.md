# DyslexiRead User Testing Protocol (v1 MVP Pilot)

## A. Purpose

This pilot study evaluates the **DyslexiRead** v1 Chrome extension MVP with student readers. Specifically, we want to learn:
1. **Usability:** Can students find, understand, and operate the controls independently without guidance?
2. **Feature usefulness:** Which reading adjustments (spacing, typography, page tint/contrast, Text-to-Speech, Reading Guide, profiles) feel genuinely helpful during reading?
3. **Retention & adoption:** Would students continue using DyslexiRead for their regular online studying, and what problems or friction points get in the way?

---

## B. Participants

- **Target size:** Approximately **5–10 student participants** (college/university or upper-secondary students who regularly read online articles or course pages).
- **Scope note:** This is a small exploratory usability pilot intended to surface major usability issues and qualitative feedback; it is **not** a statistically representative sample.

---

## C. Testing Environment

- **Device:** Laptop or desktop computer
- **Browser:** Google Chrome (desktop)
- **Extension setup:** DyslexiRead (`dist/`) pre-loaded as an unpacked extension in `chrome://extensions` (or installed by the participant during Task 1 if testing setup)
- **Test webpage:** A text-heavy webpage such as a Wikipedia article (e.g., `https://en.wikipedia.org/wiki/Photosynthesis`), a long-form blog post, or a sample course reading page
- **Setting:** A quiet environment with minimal distractions; audio enabled (headphones or speakers) for Text-to-Speech testing

---

## D. Test Tasks

Give participants one task at a time. **Do not tell participants which button, slider, or menu item to click.** Phrase tasks as realistic goals:

1. **Open the extension:**  
   *"You are about to read this webpage for a class. Open the DyslexiRead tool in Chrome and make sure it is active on this page."*
2. **Change the page tint:**  
   *"The bright white background feels harsh. Adjust the page background colour to something softer to read on."*
3. **Adjust line spacing:**  
   *"The lines of text feel too crowded together. Increase the vertical space between lines until it feels comfortable."*
4. **Adjust letter spacing:**  
   *"Try increasing the space between individual letters in the article text."*
5. **Use Text-to-Speech:**  
   *"Listen to a paragraph on this page being read aloud, then pause it and stop it when you are done."*
6. **Activate and move the Reading Guide:**  
   *"Turn on the reading guide to help keep your place on a line, move it to a different paragraph on the screen, and then turn it off."*
7. **Reset settings:**  
   *"You want to clear all of your custom changes and go back to the default settings."*
8. **Turn the extension OFF:**  
   *"Turn DyslexiRead completely off so the webpage looks like it did before."*

---

## E. Observation Rules

During the tasks, the moderator must:
- **Avoid teaching:** Do not point to controls, explain icons, or rescue the participant unless they are completely stuck after a genuine attempt (note that assistance was needed).
- **Record hesitation and errors:** Note where the participant pauses, clicks the wrong control, misreads a label, or looks confused.
- **Record independence:** Mark whether each task was completed independently, with a hint, or not completed.
- **Avoid leading questions:** Do not ask *"Was that easy?"* or *"Did you like the Reading Guide?"* during tasks.
- **Encourage think-aloud:** Invite the participant to share what they are looking for or thinking as they go, if they feel comfortable doing so.

---

## F. Post-Test Interview

Ask these neutral, open-ended questions after all tasks are complete:
1. Overall, how easy or difficult was it to use DyslexiRead?
2. Were any controls, labels, or icons confusing or hard to find?
3. Which feature or features felt most useful to you while reading?
4. Which feature or features felt least useful, or unnecessary?
5. Did you notice any bugs, visual glitches, or unexpected behaviour on the webpage?
6. Would you use DyslexiRead again for your own reading or studying? Why or why not?

---

## G. Privacy and Consent

- **Voluntary participation:** Participation is completely voluntary; participants may pause or stop at any time without penalty.
- **Anonymity:** Use a participant code (e.g., `P01`, `P02`) on all forms and notes. Do not collect names or identifying personal details unless required for scheduling, and store any scheduling info separately.
- **No medical information:** Do **not** collect sensitive medical information and do **not** ask participants to disclose whether they have dyslexia or any learning disability.
- **Non-diagnostic disclaimer:** Inform participants clearly before starting that **DyslexiRead is a general reading customization aid, not a diagnostic or medical tool**.
