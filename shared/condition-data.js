window.IRISCOPE_CONDITIONS = {
  myopia: {
    key: "myopia",
    title: "Myopia",
    navLabel: "Myopia",
    simulatorTitle: "IRISCOPE",
    simulatorSubtitle: "How you would see if you had Myopia!",
    signPrefix: "-",
    presetValues: [2, 10, 18],
    presetLabels: ["-2.0D", "-10.0D", "-18.0D"],
    focusBlurMultipliers: [0.6, 1, 1.4],
    lensCopy: "Far objects blur first",
    summary: "Myopia, or nearsightedness, makes nearby objects easier to see while distant objects lose sharpness because light focuses in front of the retina.",
    impact: "Reading a phone or book can feel comfortable, but classroom boards, road signs, or faces across a room can look soft and hard to recognize.",
    correction: "Common correction includes minus-powered glasses or contact lenses, and in some cases refractive surgery.",
    accessibility: "Designs for users with myopia benefit from stronger distance readability, larger signage, and enough contrast for information viewed from farther away.",
    guideHeroTitle: "Myopia makes distant scenes soften before near vision does.",
    guideLead: "Myopia usually shows up first in classrooms, on roads, or anywhere visual information needs to stay readable from farther away. Nearby reading may still feel comfortable while distance clarity drops early.",
    visualTitle: "Distance reading and recognition",
    visualText: "Road signs, classroom boards, and faces across a room are often where the loss of clarity becomes most noticeable.",
    storyHeading: "How it works",
    storyParagraphs: [
      "Myopia is commonly explained as the eye focusing incoming light in front of the retina instead of directly on it. That means close-range details can stay clearer while the visual sharpness of distant objects drops first.",
      "In Iriscope, the simulator reflects this by keeping near focus comparatively clearer and increasing blur as the viewing distance moves farther away. The diopter control increases severity, while the focus slider shows how that loss of clarity changes across distance.",
      "In everyday life, myopia can affect classroom visibility, driving, navigation, and any environment where information needs to be read from across a room."
    ],
    factTitle: "Myopia is often first noticed outdoors or in class.",
    factText: "People may feel comfortable reading something in their hand long before they realize that distant signs or lecture boards have become hard to read.",
    triviaTitle: "Quick field note",
    triviaText: "Distance-heavy environments expose myopia faster than close-up tasks do, which is why school boards and street signs often become the first clue.",
    simulatorCtaText: "Use a sample scene or your own image to test how distance blur changes as myopia severity increases.",
    describe(diopter) {
      if (diopter < 0.5) return "Vision is clear at all distances.";
      if (diopter <= 2) return "Slight difficulty seeing distant objects.";
      if (diopter <= 5) return "Distant objects appear blurry.";
      return "Severe difficulty seeing far objects.";
    }
  },
  hypermetropia: {
    key: "hypermetropia",
    title: "Hypermetropia",
    navLabel: "Hypermetropia",
    simulatorTitle: "IRISCOPE",
    simulatorSubtitle: "How you would see if you had Hypermetropia!",
    signPrefix: "",
    presetValues: [2, 10, 18],
    presetLabels: ["2.0D", "10.0D", "18.0D"],
    focusBlurMultipliers: [1.4, 1, 0.6],
    lensCopy: "Near reading gets harder",
    summary: "Hypermetropia, or farsightedness, makes close objects harder to focus on because the eye tends to focus light behind the retina.",
    impact: "Reading, phone use, and nearby detailed work can feel tiring or blurry, while distant objects may appear clearer.",
    correction: "Common correction includes plus-powered glasses or contact lenses, with treatment depending on severity and eye strain.",
    accessibility: "Interfaces should support comfortable near reading with generous font sizes, good spacing, and strong contrast for close-view tasks.",
    guideHeroTitle: "Hypermetropia makes close reading feel blurrier and more tiring.",
    guideLead: "Hypermetropia often affects near work before it affects distant scenes. It can appear as blur, eye strain, or visual fatigue during reading, phone use, and other close-focus tasks.",
    visualTitle: "Close reading and visual strain",
    visualText: "Books, phones, and fine-detail tasks often feel more uncomfortable than looking across a room.",
    storyHeading: "How it works",
    storyParagraphs: [
      "Hypermetropia is usually described as the eye tending to focus light behind the retina, which makes nearby objects harder to bring into sharp focus. That is why close tasks like reading or phone use can feel more demanding than mid- or far-distance viewing.",
      "In Iriscope, this is modeled as the reverse of myopia: near focus receives the strongest blur while farther viewing remains clearer by comparison. The simulator keeps the interaction simple so the difference between conditions stays easy to understand.",
      "In real life, hypermetropia may show up during sustained reading, detail work, or close inspection tasks."
    ],
    factTitle: "Hypermetropia can feel like effort before it feels like obvious blur.",
    factText: "Some people notice tired eyes, discomfort, or a need to hold things farther away even before they describe the issue as blurry.",
    triviaTitle: "Quick field note",
    triviaText: "Hypermetropia is often experienced as near-task fatigue, which is why close reading can feel frustrating before distance vision seems affected.",
    simulatorCtaText: "Use the near, mid, and far focus positions to compare how close tasks become harder to see than distant ones.",
    describe(diopter) {
      if (diopter < 0.5) return "Vision is mostly clear, but close focus may still feel strained.";
      if (diopter <= 2) return "Nearby objects appear slightly blurry.";
      if (diopter <= 5) return "Difficulty focusing on close objects.";
      return "Severe difficulty reading or seeing nearby objects.";
    }
  },
  cataract: {
    key: "cataract",
    title: "Cataract",
    navLabel: "Cataract",
    simulatorTitle: "IRISCOPE",
    simulatorSubtitle: "How you would see if you had Cataract!",
    signPrefix: "",
    presetValues: [2, 10, 18],
    presetLabels: ["Low (2)", "Medium (10)", "High (18)"],
    focusBlurMultipliers: [0.8, 0.8, 0.8],
    lensCopy: "Scenes look cloudy",
    summary: "Cataract causes the eye's natural lens to become cloudy, reducing clarity, brightness, and contrast across the whole scene.",
    impact: "Everyday vision can feel hazy, washed out, and low-contrast, especially in glare-heavy settings or dim light.",
    correction: "Cataracts are usually managed definitively through surgery that replaces the cloudy lens with a clear artificial lens.",
    accessibility: "Low-contrast interfaces, glare, and faint typography become much harder to use, so strong contrast and visual clarity matter more.",
    guideHeroTitle: "Cataract reduces clarity, brightness, and contrast across the whole scene.",
    guideLead: "Cataract is different from refractive conditions because the issue is not only about distance-based focus. The whole view can feel cloudier, flatter, and less visually crisp.",
    visualTitle: "Overall scene clarity",
    visualText: "The world can feel hazy and washed out rather than simply near-blurry or far-blurry.",
    storyHeading: "How it works",
    storyParagraphs: [
      "Cataract happens when the eye's natural lens becomes cloudy, which scatters and blocks light before it reaches the retina. That is why the effect often feels broader than a refractive error.",
      "In Iriscope, cataract is simulated using persistent blur combined with brightness, contrast, and saturation reduction plus a haze overlay. This keeps it visually distinct from myopia and hypermetropia, which are modeled more through distance-based focus changes.",
      "Everyday tasks can become harder in low-contrast scenes, bright glare, or visually busy environments."
    ],
    factTitle: "Cataract changes the whole tone of a scene, not just its focus.",
    factText: "People often describe cataract vision as cloudy, dim, or washed out because the issue also affects contrast and light transmission.",
    triviaTitle: "Quick field note",
    triviaText: "Because cataract affects the full scene, better contrast and reduced glare can matter just as much as sharpness.",
    simulatorCtaText: "Open the cataract view to see how haze, blur, and contrast loss change the overall feel of an image.",
    describe() {
      return "Vision appears cloudy or foggy, like looking through a mist.";
    }
  },
  astigmatism: {
    key: "astigmatism",
    title: "Astigmatism",
    navLabel: "Astigmatism",
    simulatorTitle: "IRISCOPE",
    simulatorSubtitle: "How you would see if you had Astigmatism!",
    signPrefix: "",
    presetValues: [1.5, 3.5, 6],
    presetLabels: ["Mild (1.5)", "Moderate (3.5)", "Strong (6)"],
    focusBlurMultipliers: [1.05, 0.9, 1.1],
    lensCopy: "Edges smear and ghost",
    summary: "Astigmatism happens when the eye does not focus light evenly, often causing stretched edges, ghosting, or smeared detail rather than simple near-only or far-only blur.",
    impact: "Text, lights, and sharp edges can look shadowed or doubled, especially during reading, night viewing, or whenever fine detail needs to stay crisp.",
    correction: "Common correction includes cylindrical glasses or toric contact lenses, and treatment depends on the amount and axis of the astigmatism.",
    accessibility: "Thin strokes, low-contrast text, and tightly packed detail can become harder to resolve, so clarity, spacing, and edge definition matter more.",
    guideHeroTitle: "Astigmatism makes edges smear, stretch, or ghost instead of simply going out of focus.",
    guideLead: "Astigmatism often feels different from basic blur. Instead of only near or far becoming soft, letters, lights, and edges can look shadowed, doubled, or unevenly focused across the scene.",
    visualTitle: "Edge sharpness and text clarity",
    visualText: "Text, window frames, signs, and bright points of light often reveal astigmatism fastest because crisp edges start to smear or split.",
    storyHeading: "How it works",
    storyParagraphs: [
      "Astigmatism is usually described as the eye focusing light unevenly because the cornea or lens has different curvature across different directions. That means the image does not sharpen evenly into a single clean focal point.",
      "In Iriscope, astigmatism is modeled with directional blur and slight ghosting so edges look stretched or doubled instead of just becoming uniformly softer. The diopter slider increases the strength of that distortion.",
      "In everyday life, astigmatism often shows up in reading, fine detail work, screens, and night scenes where bright lights can gain halos or directional smearing."
    ],
    factTitle: "Astigmatism often looks like shadowed detail, not just blur.",
    factText: "Many people describe astigmatism as letters having a faint echo or lights looking streaked, especially at night or during long reading sessions.",
    triviaTitle: "Quick field note",
    triviaText: "Astigmatism is easier to notice on high-contrast edges, which is why text and headlights can feel more uncomfortable than softer natural scenes.",
    simulatorCtaText: "Try a text-heavy or street scene to see how directional blur and ghosting change edge clarity under astigmatism.",
    describe(diopter) {
      if (diopter < 0.5) return "Edges appear mostly crisp and evenly focused.";
      if (diopter <= 2) return "Fine detail looks slightly smeared or shadowed.";
      if (diopter <= 4) return "Text and edges begin to show directional blur.";
      return "Strong ghosting and smeared detail reduce overall sharpness.";
    }
  },
  "colour-blindness": {
    key: "colour-blindness",
    title: "Colour Blindness",
    navLabel: "Colour Blindness",
    simulatorTitle: "IRISCOPE",
    simulatorSubtitle: "Explore how colour-coded scenes change under different colour-vision deficiencies.",
    signPrefix: "",
    presetValues: [0, 0, 0],
    presetLabels: ["Coming", "Soon", "Soon"],
    focusBlurMultipliers: [1, 1, 1],
    lensCopy: "Colours lose distinction",
    entryTarget: "simulate",
    simulatorReady: true,
    defaultSubtype: "deuteranopia",
    subtypes: {
      protanopia: {
        title: "Protanopia",
        shortLabel: "Red-reduced",
        cssFilter: "saturate(0.68) sepia(0.18) hue-rotate(-18deg) contrast(0.96) brightness(0.98)",
        description: "Reds can appear darker and become harder to distinguish from greens or browns, which affects status colours, charts, and coloured UI states."
      },
      deuteranopia: {
        title: "Deuteranopia",
        shortLabel: "Green-reduced",
        cssFilter: "saturate(0.58) hue-rotate(10deg) contrast(0.95) brightness(1.01)",
        description: "Red and green hues can become much closer together, making common success/error colour pairings and data visualisations harder to read quickly."
      },
      tritanopia: {
        title: "Tritanopia",
        shortLabel: "Blue-reduced",
        cssFilter: "saturate(0.7) sepia(0.08) hue-rotate(58deg) contrast(0.94) brightness(1.02)",
        description: "Blue and yellow distinctions weaken, which can flatten maps, labels, and interfaces that rely on those colour families."
      }
    },
    summary: "Colour blindness changes how certain colours are distinguished, often making some shades look much closer together than they do for people with typical colour perception.",
    impact: "Charts, status indicators, maps, buttons, and interfaces that rely only on colour can become harder to interpret quickly and confidently.",
    correction: "There is no universal correction, so the most important support often comes from better design choices, clearer contrast, and non-colour cues.",
    accessibility: "Never rely on colour alone. Pair colour with labels, icons, patterns, or position so information stays readable for more people.",
    guideHeroTitle: "Colour blindness changes how colour differences are read, not just how sharp a scene looks.",
    guideLead: "Unlike refractive conditions, colour blindness is about how certain hues are distinguished. The challenge often appears in charts, traffic-style signals, interface states, and any design that depends only on colour differences.",
    visualTitle: "Signals, charts, and colour-coded UI",
    visualText: "The problem usually appears where colour carries meaning on its own, especially in labels, warnings, maps, or dashboards.",
    storyHeading: "How it works",
    storyParagraphs: [
      "Colour blindness is not about blur or distance-based focus. It affects how certain wavelengths are distinguished, which can make different colours collapse into more similar-looking tones.",
      "That matters a lot in digital products because interfaces often use colour to signal status, urgency, success, failure, or selection. If colour is the only cue, the message can become ambiguous.",
      "Iriscope provides subtype-based colour-view simulations as educational approximations. They illustrate how colour distinctions can change, but do not reproduce every person's perception or replace clinical assessment."
    ],
    factTitle: "Colour confusion usually becomes obvious when colour carries meaning.",
    factText: "A scene can still look visually sharp while colour-coded information becomes harder to distinguish, especially in charts, alerts, and state indicators.",
    triviaTitle: "Quick field note",
    triviaText: "Accessibility issues often appear fastest in interfaces that use red/green or blue/yellow differences without text, icons, or pattern support.",
    simulatorCtaText: "Use the simulator to compare protanopia, deuteranopia, and tritanopia views on the same scene so colour-based meaning can be evaluated more clearly.",
    describe() {
      return "Use the subtype controls to compare how colour-coded information changes when hue distinctions become harder to read.";
    }
  }
};

window.getIriscopeCondition = function getIriscopeCondition(conditionKey) {
  return window.IRISCOPE_CONDITIONS[conditionKey] || window.IRISCOPE_CONDITIONS.myopia;
};
