// Service catalogue: categories (left column of the Services menu) and the
// services inside each (right column). Each service gets a page at
// /services/<slug>. To add a service, add an entry here; the menu, footer and
// page are generated from this file.
//
// `qualify` controls the "checked twice" section on the page:
//   'lead' | 'appointment' | 'buyer' | 'response' | false (closing pages)

export const categories = [
  {
    id: 'real-estate',
    name: 'Real Estate',
    blurb: 'Seller, listing, closing and disposition',
    icon: 'home',
    // Overview page that targets "real estate lead generation" (lib/hub-page.js).
    hub: { path: '/real-estate-lead-generation', name: 'Real estate lead generation' },
  },
  {
    id: 'contractors',
    name: 'Contractors',
    blurb: 'Solar and roofing appointment setting',
    icon: 'tool',
  },
  {
    id: 'b2b',
    name: 'B2B',
    blurb: 'Business lead generation and closing',
    icon: 'briefcase',
  },
  {
    id: 'b2c',
    name: 'B2C',
    blurb: 'Consumer lead generation',
    icon: 'user',
  },
  {
    id: 'surveys',
    name: 'Surveys',
    blurb: 'Phone surveys and accredited investor leads',
    icon: 'clipboard',
  },
];

export const services = [
  // ---------------------------------------------------------------- Real Estate
  {
    slug: 'real-estate-seller-leads',
    category: 'real-estate',
    name: 'Real Estate Seller Leads',
    title: 'Real Estate Seller Leads by Cold Calling',
    description: 'Nexta Investment cold calls property owners in your US markets and delivers motivated seller leads, qualified twice and sent straight to your CRM.',
    h1: 'Motivated seller leads, called and qualified for you.',
    lead: 'Our agents cold call property owners in the markets you choose and find the ones open to selling. Every lead is qualified against your criteria, checked twice, and sent straight to your CRM.',
    included: [
      ['Targeted owner outreach', 'Calls focus on the markets, property types and owner profiles you choose.'],
      ['Motivation and timeline', "Agents confirm the owner's reason for selling, their timeline and their price expectations."],
      ['Property details', 'Condition, occupancy and the property details you ask for are captured on the call.'],
      ['Straight into your CRM', 'Qualified seller leads arrive where your acquisitions team already works.'],
    ],
    qualify: 'lead',
    faq: [
      ['What makes a seller lead qualified?', 'You decide. Before the campaign starts we agree your criteria, for example motivation, timeline and price expectations, and agents confirm each one on the call.'],
      ['Which markets can you call?', 'We call the US markets you choose and follow the calling-hour rules of each state.'],
    ],
  },
  {
    slug: 'real-estate-listing-leads',
    category: 'real-estate',
    name: 'Real Estate Listing Leads',
    title: 'Real Estate Listing Leads for Agents',
    description: 'Nexta Investment calls homeowners in your farm area and finds the ones ready to list, so your agents spend their time on listing appointments.',
    h1: 'Homeowners ready to list, delivered to your agents.',
    lead: 'We call homeowners in your farm area and find the ones thinking about selling with an agent. Your agents get qualified listing leads instead of cold lists.',
    included: [
      ['Homeowner conversations', 'Agents call homeowners in the areas you farm and start real conversations about selling.'],
      ['Listing intent and timeline', 'Each lead is checked for intent to list, timeline and the details your agents need.'],
      ['Ready for your agents', 'Leads arrive in your CRM, ready for a listing appointment.'],
      ['Recorded calls', 'Every conversation is recorded, so your agents know exactly what was said.'],
    ],
    qualify: 'lead',
    faq: [
      ['Who are listing leads for?', 'Real estate agents and brokerages that want more homeowners ready to list with them.'],
      ['Can you book listing appointments too?', 'Yes. Tell us when your agents are available and we can book qualified homeowners straight into their calendars.'],
    ],
  },
  {
    slug: 'real-estate-closing',
    category: 'real-estate',
    name: 'Real Estate Closing',
    title: 'Real Estate Closing Services for Investors',
    description: "Nexta Investment's closers work your qualified seller leads through to a signed contract, so no motivated seller goes cold.",
    h1: 'Seller leads worked through to a signed contract.',
    lead: 'Our closers pick up your qualified seller leads and take them through the offer conversation to a signed contract, so no motivated seller goes cold.',
    included: [
      ['Closers briefed on your buy box', 'Before the first call we learn your buying criteria, offer approach and terms.'],
      ['Offer conversations', 'Closers present your offer and handle the questions sellers raise.'],
      ['Structured follow-up', 'Sellers who need time are followed up, so warm leads stay warm.'],
      ['Outcomes in your CRM', "Every lead's status and outcome is updated directly in your CRM."],
    ],
    qualify: false,
    faq: [
      ['What counts as a closed deal?', 'We agree that with you before the campaign starts, for example a signed purchase agreement.'],
      ['Can closing be combined with seller lead generation?', 'Yes. We can run the whole process, from the first cold call to the signed contract.'],
    ],
  },
  {
    slug: 'real-estate-dispositioning',
    category: 'real-estate',
    name: 'Real Estate Dispositioning',
    title: 'Real Estate Dispositioning: Find Buyers for Your Deals',
    description: 'Nexta Investment calls cash buyers and investors for you, presents your deals and hands you the buyers who are ready to move.',
    h1: 'Find buyers for your deals, faster.',
    lead: 'We call the cash buyers and investors on your list, present your deals and find out who is ready to move, so your contracts reach the right buyer before they expire.',
    included: [
      ['Buyer outreach', 'Agents call the cash buyers and investors on your buyers list.'],
      ['Deal presentation', 'Each buyer hears the property details and terms of your deal.'],
      ['Buyer qualification', 'Agents confirm buying criteria, budget and timeline.'],
      ['Interested buyers in your CRM', 'Buyers who want the deal are handed to you, ready for your dispo team.'],
    ],
    qualify: 'buyer',
    faq: [
      ['Who is dispositioning for?', 'Wholesalers and investors who need to find buyers for properties or contracts.'],
      ['Do you use our buyers list?', 'Yes. We call the buyers you provide and present the deals you share with us.'],
    ],
  },

  // ---------------------------------------------------------------- Contractors
  {
    slug: 'solar-appointment-setting',
    category: 'contractors',
    name: 'Solar Appointment Setting',
    title: 'Solar Appointment Setting for Installers',
    description: 'Nexta Investment calls homeowners, qualifies them for solar and books appointments for your sales reps, qualified twice and synced to your CRM.',
    h1: 'Solar appointments with qualified homeowners.',
    lead: 'We call homeowners in your service area, qualify them for solar and book them straight into your reps\' calendars, so your team spends its time in front of real buyers.',
    included: [
      ['Homeowner qualification', 'Agents confirm the points you set, such as homeownership, power bill, credit, roof and utility.'],
      ['Booked into your calendar', 'Qualified homeowners are booked into the slots your reps can take.'],
      ['Full details for your rep', 'Each appointment arrives in your CRM with the homeowner\'s answers.'],
      ['Recorded calls', 'Every booking call is recorded, so you can hear what the homeowner agreed to.'],
    ],
    qualify: 'appointment',
    faq: [
      ['What do you check before booking a solar appointment?', 'The criteria you set. For solar that is often homeownership, power bill, credit, roof and utility.'],
      ['Which areas can you cover?', 'We call homeowners in the US service areas you choose and follow the calling-hour rules of each state.'],
    ],
  },
  {
    slug: 'roofing-appointment-setting',
    category: 'contractors',
    name: 'Roofing Appointment Setting',
    title: 'Roofing Appointment Setting for Contractors',
    description: 'Nexta Investment calls homeowners in your service area and books qualified roofing appointments for your estimators.',
    h1: 'Roofing appointments with homeowners who need a roof.',
    lead: 'We call homeowners in your service area, find the ones who need roofing work and book them in with your estimators.',
    included: [
      ['Homeowner qualification', 'Agents confirm homeownership, roof age and condition, and the other points you set.'],
      ['Booked inspections', 'Qualified homeowners are booked into your estimators\' open slots.'],
      ['Full details for your team', 'Each appointment arrives in your CRM with the homeowner\'s answers.'],
      ['Recorded calls', 'Every booking call is recorded, so you can hear what the homeowner agreed to.'],
    ],
    qualify: 'appointment',
    faq: [
      ['What do you check before booking?', 'The criteria you set, for example homeownership, roof age and condition, and the homeowner\'s timeline.'],
      ['Which areas can you cover?', 'We call homeowners in the US service areas you choose and follow the calling-hour rules of each state.'],
    ],
  },

  // ---------------------------------------------------------------- B2B
  {
    slug: 'b2b-lead-generation',
    category: 'b2b',
    name: 'B2B Lead Generation',
    title: 'B2B Lead Generation by Cold Calling',
    description: 'Nexta Investment cold calls businesses that match your ideal customer profile, reaches decision makers and delivers qualified B2B leads to your CRM.',
    h1: 'Decision makers, reached and qualified.',
    lead: 'We cold call the businesses that match your ideal customer profile, get past the front desk to the people who decide, and qualify them against your criteria.',
    included: [
      ['Built around your ICP', 'Calls target the industries, company sizes and roles you choose.'],
      ['Reaching decision makers', 'Experienced agents work through gatekeepers to the people who make the call.'],
      ['Qualification on every call', 'Agents confirm need, timeline and the points you set before a lead counts.'],
      ['Straight into your CRM', 'Qualified B2B leads arrive where your sales team already works.'],
    ],
    qualify: 'lead',
    faq: [
      ['What counts as a qualified B2B lead?', 'You decide. We agree your criteria up front, for example role, company size, need and timeline, and agents confirm each one.'],
      ['Can you book meetings with my sales team?', 'Yes. Qualified decision makers can be booked straight into your team\'s calendar.'],
    ],
  },
  {
    slug: 'b2b-closing',
    category: 'b2b',
    name: 'B2B Closing',
    title: 'B2B Closing Services: Outsourced Sales Closers',
    description: "Nexta Investment's closers take qualified B2B leads through the sales conversation to a signed deal on your behalf.",
    h1: 'B2B deals taken from interest to signature.',
    lead: 'Our closers take your qualified business leads through the sales conversation to a signed deal, so your pipeline turns into revenue without growing your sales team.',
    included: [
      ['Closers briefed on your offer', 'Before the first call we learn your product, pricing and terms.'],
      ['Sales conversations', 'Closers present your offer and handle the objections buyers raise.'],
      ['Structured follow-up', 'Prospects who need time are followed up, so warm deals do not go cold.'],
      ['Outcomes in your CRM', "Every deal's status and outcome is updated directly in your CRM."],
    ],
    qualify: false,
    faq: [
      ['What counts as a closed deal?', 'We agree that with you before the campaign starts, for example a signed contract or a confirmed order.'],
      ['Can closing be combined with B2B lead generation?', 'Yes. We can run the whole process, from the first cold call to the signed deal.'],
    ],
  },

  // ---------------------------------------------------------------- B2C
  {
    slug: 'b2c-lead-generation',
    category: 'b2c',
    name: 'B2C Lead Generation',
    title: 'B2C Lead Generation by Cold Calling',
    description: 'Nexta Investment calls consumers for your offer, qualifies them against your criteria and delivers B2C leads ready to talk.',
    h1: 'Consumer leads that are ready to talk.',
    lead: 'We call consumers in your target market, introduce your offer and find the people who are interested, so your team only talks to prospects who want to hear from you.',
    included: [
      ['Targeted consumer outreach', 'Calls focus on the audience and areas you choose.'],
      ['Clear, compliant openings', 'Every call starts with who we are, why we are calling and what is on offer.'],
      ['Qualification on every call', 'Agents confirm interest and the points you set before a lead counts.'],
      ['Straight into your CRM', 'Qualified consumer leads arrive where your team already works.'],
    ],
    qualify: 'lead',
    faq: [
      ['What counts as a qualified B2C lead?', 'You decide. We agree your criteria before the campaign starts, and agents confirm each one on the call.'],
      ['How do you handle opt-outs?', 'Call lists are scrubbed against Do Not Call records, and opt-out requests are handled through our dialer.'],
    ],
  },

  // ---------------------------------------------------------------- Surveys
  {
    slug: 'phone-surveys',
    category: 'surveys',
    name: 'Surveys',
    title: 'Phone Survey Services',
    description: 'Nexta Investment runs phone surveys with experienced, C2-level agents and delivers checked, consistent responses to your CRM or sheet.',
    h1: 'Phone surveys with real answers.',
    lead: 'Our agents run your survey over the phone, ask every question the same way and record clear answers, so your results are consistent and ready to use.',
    included: [
      ['Your questions, word for word', 'Agents follow your survey script so every respondent hears the same questions.'],
      ['Natural conversations', 'C2-level English keeps respondents comfortable and answering.'],
      ['Recorded calls', 'Every survey call is recorded, so answers can be checked when it matters.'],
      ['Results where you need them', 'Responses go straight into your CRM, or into a shared sheet if you prefer.'],
    ],
    qualify: 'response',
    faq: [
      ['What kinds of surveys can you run?', 'Phone surveys built around your own questions, from short market questions to longer scripted surveys.'],
      ['How do I receive the results?', 'Responses go straight into your CRM, or into a shared sheet if you prefer.'],
    ],
  },
  {
    slug: 'accredited-investor-leads',
    category: 'surveys',
    name: 'Accredited Investor Leads',
    title: 'Accredited Investor Leads by Phone Survey',
    description: 'Nexta Investment surveys prospects by phone to find accredited investors interested in your investment opportunities, qualified twice and sent to your CRM.',
    h1: 'Accredited investors who want to hear from you.',
    lead: 'Our agents survey prospects by phone to find accredited investors with a real interest in investment opportunities like yours, so your team only speaks with qualified, interested investors.',
    included: [
      ['Survey-based screening', 'Agents run a short survey that asks about investment interests, experience and accredited status.'],
      ['Accredited status, self-reported', 'Each prospect is asked whether they meet the accredited investor requirements, and their answers are recorded.'],
      ['Interest and timing', 'Agents confirm the type of opportunities the investor is interested in and when they are looking to invest.'],
      ['Straight into your CRM', 'Qualified investor leads arrive with their survey answers, ready for your team.'],
    ],
    qualify: 'lead',
    faq: [
      ['What is an accredited investor?', "In the US, an accredited investor is someone who meets the SEC's income or net worth requirements to invest in certain private offerings."],
      ['Do you verify accredited status?', 'Prospects self-report their status on the survey call. Formal verification stays with you, as part of your own investor onboarding.'],
    ],
  },
];

export const servicesBySlug = new Map(services.map((s) => [s.slug, s]));
export const categoriesById = new Map(categories.map((c) => [c.id, c]));
export const servicesInCategory = (id) => services.filter((s) => s.category === id);
