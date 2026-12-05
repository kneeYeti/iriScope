window.IRISCOPE_GUIDES = {
  myopia: {
    title: "Myopia",
    alternateName: "Nearsightedness",
    introduction: "Myopia is a refractive error in which distant objects may look blurry while near objects can remain clearer. The amount and pattern of blur vary from person to person.",
    comparisonImage: "myopia-comparison.svg",
    comparisonAlt: "Two views of the same street scene. In the myopia example, distant sign detail is softer while nearby detail remains clearer. This is an educational approximation, not a prediction of an individual's vision.",
    comparisonCaption: "The illustration emphasizes distance detail; real experiences vary.",
    effectTitle: "Distant detail may soften",
    effectSummary: "Look at objects across a room or farther away. Near tasks can be clearer, but myopia can occur alongside other vision conditions.",
    observations: [
      "Far-away signs or classroom boards may be harder to read.",
      "Squinting or eye strain can occur when trying to see distant detail.",
      "The degree of blur depends on the person's refractive error."
    ],
    mechanismTitle: "Light focuses in front of the retina",
    mechanism: "The eye's length or the shape of its cornea or lens can cause incoming light from a distant object to come to focus before it reaches the retina. The retina then receives a less sharply focused image.",
    mechanismImage: "myopia-optics.svg",
    mechanismAlt: "Simplified eye cross-section showing parallel rays from a distant object converging in front of the retina in myopia.",
    mechanismCaption: "Simplified ray diagram; not to scale.",
    additional: [
      { title: "Causes and contributing factors", paragraphs: ["Myopia can occur when the eyeball is longer than usual from front to back, or when the cornea or lens bends light so it focuses in front of the retina."] },
      { title: "Signs and symptoms", paragraphs: ["Common signs can include difficulty seeing far-away objects, squinting, and eye strain. Some people have few noticeable symptoms, so this guide cannot determine whether someone has myopia."] },
      { title: "Correction and care", paragraphs: ["Eyeglasses and contact lenses can correct refractive error. Other options may be appropriate for some people; an eye-care professional can discuss individual needs and risks."] },
      { title: "Explore the science", paragraphs: ["For a distant object, incoming light rays are treated as nearly parallel in this simplified diagram. In myopia, the eye's optical power and length bring those rays together before the retinal surface.", "Iriscope changes image blur with a simple distance-and-severity model. It does not calculate an individual eye's optical prescription or reproduce retinal image formation."] }
    ],
    references: [
      { title: "Nearsightedness (Myopia) - National Eye Institute", url: "https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/nearsightedness-myopia" },
      { title: "Types of Refractive Errors - National Eye Institute", url: "https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/refractive-errors/types-refractive-errors" }
    ]
  },
  hypermetropia: {
    title: "Hypermetropia",
    alternateName: "Farsightedness (hyperopia)",
    introduction: "Hypermetropia can make close work harder to focus on. How it feels depends on factors including the amount of refractive error and how much the eye can accommodate.",
    comparisonImage: "hypermetropia-comparison.svg",
    comparisonAlt: "Two views of the same reading scene. The hypermetropia example softens nearby text while a farther object remains more distinct. This is illustrative only; people experience hypermetropia differently.",
    comparisonCaption: "Near detail is highlighted; distance vision is not always unaffected.",
    effectTitle: "Near focus may take more effort",
    effectSummary: "Close reading can be blurry or tiring. Some people compensate by accommodating, especially when younger; others can have blur at more than one distance.",
    observations: [
      "Small print or phone text may be difficult to focus on.",
      "Near work can be associated with eye strain or headaches.",
      "Mild hypermetropia may cause few symptoms; experiences vary."
    ],
    mechanismTitle: "Light tends to focus behind the retina",
    mechanism: "When accommodation is relaxed, the eye's length or focusing power can make light converge behind the retina. Accommodation can change the lens's focusing power, so the effect on everyday vision is not identical for everyone.",
    mechanismImage: "hypermetropia-optics.svg",
    mechanismAlt: "Simplified eye cross-section showing distant light rays that would focus behind the retina when accommodation is relaxed.",
    mechanismCaption: "Simplified ray diagram; accommodation and individual eyes change the experience.",
    additional: [
      { title: "Causes and contributing factors", paragraphs: ["Hypermetropia can occur when the eyeball is shorter than usual from front to back or when the cornea or lens does not bend light enough to bring it to focus on the retina."] },
      { title: "Signs and symptoms", paragraphs: ["Close-up blur, eye strain, or headaches during reading can occur. Some people may also find switching focus between close and distant tasks takes effort. Mild hypermetropia may not be noticeable, and significant error can affect clarity at more than one distance."] },
      { title: "Correction and care", paragraphs: ["Eyeglasses or contact lenses are common options. Other treatments may suit some adults. An eye-care professional can measure the refractive error and explain suitable choices."] },
      { title: "Explore the science", paragraphs: ["With accommodation relaxed, distant light rays may converge behind the retinal surface in a hyperopic eye. Accommodation changes the lens's focusing power and can compensate to different degrees; this simplified diagram does not model that dynamic response.", "Iriscope reverses the distance emphasis used for myopia as an educational control, not as an optical model of accommodation."] }
    ],
    references: [
      { title: "Farsightedness (Hyperopia) - National Eye Institute", url: "https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/farsightedness-hyperopia" },
      { title: "Types of Refractive Errors - National Eye Institute", url: "https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/refractive-errors/types-refractive-errors" },
      { title: "Refractive Errors - American Academy of Ophthalmology", url: "https://www.aao.org/education/basic-skills/refractive-errors" }
    ]
  },
  astigmatism: {
    title: "Astigmatism",
    alternateName: "A refractive error",
    introduction: "Astigmatism can make near and distant details look blurry or distorted. It is not simply distance blur: the eye bends light differently across directions.",
    comparisonImage: "astigmatism-comparison.svg",
    comparisonAlt: "Two views of the same high-contrast text and line pattern. In the astigmatism example, selected edges have directional ghosting. The image is a simplified illustration, not an individual's view.",
    comparisonCaption: "Directional edge effects are shown for explanation, not as a clinical simulation.",
    effectTitle: "Edges may look distorted",
    effectSummary: "Fine lines, letters, and bright edges can look smeared or shadowed. The pattern and strength differ between people and with the axis of astigmatism.",
    observations: [
      "Blur or distortion may affect near and far objects.",
      "High-contrast text and straight edges can make distortion easier to notice.",
      "Astigmatism can occur with myopia or hypermetropia."
    ],
    mechanismTitle: "Different directions bend light differently",
    mechanism: "The cornea or lens can have different curvature in different meridians. Those directions then have different focusing power, so light does not converge to one sharp point in the same way as a simple spherical refractive error.",
    mechanismImage: "astigmatism-optics.svg",
    mechanismAlt: "Schematic eye diagram showing two principal meridians with different focusing power and separate focal regions.",
    mechanismCaption: "Simplified illustration of directional focusing; not to scale.",
    additional: [
      { title: "Causes and contributing factors", paragraphs: ["Astigmatism is commonly related to the shape of the cornea or lens. Its curvature differs by direction; the condition can be present with other refractive errors."] },
      { title: "Signs and symptoms", paragraphs: ["Blurred or distorted vision at near or far is possible. Some people notice eye strain, squinting, difficulty resolving fine detail, or smeared and shadowed points of light, while others notice little change."] },
      { title: "Correction and care", paragraphs: ["Glasses and contact lenses can correct refractive errors. Astigmatism correction accounts for both power and axis; the appropriate prescription is determined during an eye examination."] },
      { title: "Explore the science", paragraphs: ["In regular astigmatism, the eye has different refractive power in its principal meridians. The two directions therefore do not share one focal point. The diagram reduces a three-dimensional optical system to a two-dimensional sketch.", "Iriscope approximates directional blur and ghosting for demonstration. It does not model corneal topography, an individual's axis, or the full optical point-spread function."] }
    ],
    references: [
      { title: "Types of Refractive Errors - National Eye Institute", url: "https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/refractive-errors/types-refractive-errors" },
      { title: "What Is Astigmatism? - American Academy of Ophthalmology", url: "https://www.aao.org/eye-health/diseases/what-is-astigmatism" }
    ]
  },
  cataract: {
    title: "Cataract",
    alternateName: "Clouding of the natural lens",
    introduction: "A cataract is a cloudy area in the eye's natural lens. As it changes, vision may become hazy or less colorful, and bright lights may cause more glare; effects vary by person and cataract.",
    comparisonImage: "cataract-comparison.svg",
    comparisonAlt: "Two views of the same street scene. The cataract example has a hazier, lower-contrast appearance with a brighter light source. Cataracts differ, so this does not predict an individual's vision.",
    comparisonCaption: "A simplified haze and contrast example; cataracts do not all look alike.",
    effectTitle: "The whole scene may look hazy",
    effectSummary: "Cataracts affect the eye's natural lens, so changes can include blur, faded colors, glare, or difficulty seeing at night rather than a single distance-specific blur.",
    observations: [
      "Vision may become blurry, cloudy, or less colorful.",
      "Bright lamps or headlights may seem too bright or create halos.",
      "Mild cataracts may cause no noticeable symptoms at first."
    ],
    mechanismTitle: "A cloudy lens changes how light passes through",
    mechanism: "A cataract is a cloudy area in the natural lens. The clouding can interfere with light passing through and focusing on the retina, contributing to hazy vision, faded colors, or glare.",
    mechanismImage: "cataract-optics.svg",
    mechanismAlt: "Two simplified eye cross-sections compare a clear lens that transmits light toward the retina with a cloudy lens that scatters some rays.",
    mechanismCaption: "Conceptual light-path diagram; cataract type and severity vary.",
    additional: [
      { title: "Causes and contributing factors", paragraphs: ["Most cataracts are related to changes in the lens over time. Cataracts can also occur for other reasons, including eye injury or some previous eye treatments."] },
      { title: "Signs and symptoms", paragraphs: ["A cataract may not cause noticeable symptoms at first. Later changes can include cloudy or blurry vision, faded colors, glare, halos, more difficulty resolving detail in dim light, or trouble seeing at night. These changes can also have other causes."] },
      { title: "Management and treatment", paragraphs: ["An eye-care professional can assess the cause of vision changes. Brighter task lighting or an updated prescription may help some activities early on. Surgery is the way to remove a cataract, and timing is a personal decision made with an eye doctor."] },
      { title: "Explore the science", paragraphs: ["The natural lens normally transmits and focuses light. Clouding changes this path; light can be blocked or scattered, reducing image clarity and contributing to glare. The drawing simplifies the range of cataract types and densities.", "Iriscope uses blur, contrast, brightness, and haze adjustments as a visual approximation. It does not simulate the anatomy or optical scattering of a real cataract."] }
    ],
    references: [
      { title: "Cataracts - National Eye Institute", url: "https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/cataracts" },
      { title: "Causes of Cataracts - National Eye Institute", url: "https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/cataracts/causes-cataracts" },
      { title: "What Are Cataracts? - American Academy of Ophthalmology", url: "https://store.aao.org/media/resources/051170/051170%20-cataract-rf1.pdf" }
    ]
  },
  "colour-blindness": {
    title: "Colour Blindness",
    alternateName: "Colour vision deficiency",
    introduction: "Colour vision deficiency changes how some colour differences are perceived. Most forms do not remove all colour, and the colours that are difficult to distinguish vary by type.",
    comparisonImage: "colour-vision-comparison.svg",
    comparisonAlt: "A colour-coded chart shown with typical colour vision and an illustrative deuteranopia example. Labels and patterns remain alongside colour; this does not represent every person's colour perception.",
    comparisonCaption: "Example shown: deuteranopia. Use the simulator to switch subtype; individual perception varies.",
    effectTitle: "Some colour pairs may be harder to tell apart",
    effectSummary: "Colour-coded information can be difficult when it relies on hue alone. The example highlights deuteranopia; protanopia and tritanopia affect different colour distinctions.",
    observations: [
      "Protanopia and deuteranopia affect red-green discrimination.",
      "Tritanopia affects some blue-yellow distinctions.",
      "Labels, patterns, and position help carry meaning beyond colour."
    ],
    mechanismTitle: "Colour depends on combined cone signals",
    mechanism: "Cone photoreceptors in the retina respond to different ranges of light wavelengths. The visual system compares their signals; a colour vision deficiency changes some of those distinctions rather than necessarily removing all colour.",
    mechanismImage: "colour-vision-cones.svg",
    mechanismAlt: "Diagram labels three cone photoreceptor types, L, M, and S, and shows that colour perception uses combined signals. A note explains that deficiencies alter some distinctions, not always all colour.",
    mechanismCaption: "Cone labels are shorthand for different wavelength sensitivities, not literal red, green, and blue channels.",
    additional: [
      { title: "Types and colour pairs", paragraphs: ["Protanopia and deuteranopia are red-green deficiencies; tritanopia affects blue-yellow distinctions. Other forms also exist, including milder deficiencies. A single example cannot represent everyone's colour vision."] },
      { title: "Everyday signs", paragraphs: ["Difficulty may become noticeable in colour-coded charts, maps, status lights, or products. Brightness, context, labels, and patterns can all affect how easy a colour is to identify."] },
      { title: "Design and support", paragraphs: ["There is no single interface treatment that fits everyone. Pair colour with text, shapes, patterns, or position, and check that information remains understandable without colour."] },
      { title: "Explore the science", paragraphs: ["The retina contains cone photoreceptors with different wavelength sensitivities, commonly described as L, M, and S. Colour perception comes from comparing their combined responses; the labels are not literal one-cone-per-colour switches.", "Iriscope's subtype filters are educational approximations. They are not clinical models and cannot predict a person's colour perception."] }
    ],
    references: [
      { title: "Types of Color Vision Deficiency - National Eye Institute", url: "https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/color-blindness/types-color-vision-deficiency" },
      { title: "NEI research: cone photoreceptors and color vision", url: "https://www.nei.nih.gov/research-and-training/research-news/nei-scientists-use-retinal-connectomics-study-color-vision-circuitry-relevant-mood-myopia" }
    ]
  }
};
