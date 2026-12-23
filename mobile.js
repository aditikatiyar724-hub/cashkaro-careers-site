// Lines broken for the desktop width run on as one paragraph on a phone (a space where the break was).
if (matchMedia("(max-width: 760px)").matches)
  document.querySelectorAll(".hero-sub br, .sec-sub br, .minds-sub br, .journey-sub br, .crew-line br, .pc-role br, .story-intro br")
    .forEach((br) => br.replaceWith(" "));

