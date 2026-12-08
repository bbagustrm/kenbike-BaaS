import { Font } from "@react-pdf/renderer";

// react-pdf hyphenates with English rules ("Bo-gor"); addresses and product names
// must stay whole, so words only wrap to the next line.
Font.registerHyphenationCallback((word) => [word]);
