// chatbot.js
// Frontend-only chatbot that routes common questions to canned responses

(function () {
  document.addEventListener("DOMContentLoaded", function () {
    var form = document.getElementById("chatForm");
    var input = document.getElementById("chatInput");
    var messagesEl = document.getElementById("chatMessages");
    var ideasToggle = document.getElementById("chatIdeas");
    var ideasPanel = document.getElementById("chatIdeasPanel");
    const chatMessages = document.getElementById("chatMessages");
    const chatForm = document.getElementById("chatForm");
    const chatInput = document.getElementById("chatInput");
    const chatIdeasBtn = document.getElementById("chatIdeas");
    const chatIdeasPanel = document.getElementById("chatIdeasPanel");
    const chatAttachBtn = document.getElementById("chatAttach");
    const chatFileInput = document.getElementById("chatFile");

    if (!form || !input || !messagesEl) return;

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var text = (input.value || "").trim();
      if (!text) return;

      appendMessage("user", text);
      input.value = "";
      resizeTextarea();

      setTimeout(function () {
        var reply = generateReply(text);
        appendMessage("bot", reply);
      }, 300);
    });

    input.addEventListener("input", resizeTextarea);

    function resizeTextarea() {
      input.style.height = "auto";
      var max = 80;
      input.style.height = Math.min(input.scrollHeight, max) + "px";
    }

    if (ideasToggle && ideasPanel) {
      ideasToggle.addEventListener("click", function () {
        var isHidden = ideasPanel.hasAttribute("hidden");
        if (isHidden) {
          ideasPanel.removeAttribute("hidden");
        } else {
          ideasPanel.setAttribute("hidden", "hidden");
        }
      });
    }

    // Quick topic chips
    document.querySelectorAll(".faq-chips .chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var q = chip.getAttribute("data-question") || chip.textContent;
        input.value = q;
        input.focus();
      });
    });

    function appendMessage(sender, text) {
      var wrapper = document.createElement("div");
      wrapper.className = "message " + sender;

      var icon = document.createElement("div");
      icon.className = "message-icon";
      icon.innerHTML = sender === "bot" ? '<i class="fas fa-robot"></i>' : '<i class="fas fa-user"></i>';

      var bubble = document.createElement("div");
      bubble.className = "message-bubble";
      bubble.innerHTML = escapeHtml(text).replace(/\n/g, "<br>");

      wrapper.appendChild(icon);
      wrapper.appendChild(bubble);
      messagesEl.appendChild(wrapper);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function escapeHtml(str) {
      return str
        .replace(/&/g, "&")
        .replace(/</g, "<")
        .replace(/>/g, ">")
        .replace(/"/g, "''")
        .replace(/'/g, "&#039;");
    }

    function generateReply(text) {
      var q = text.toLowerCase();

      if (q.includes("schedule") || q.includes("collection")) {
        return (
          "For Koramangala, household wet waste is collected daily between 7–11 AM, " +
          "and dry waste on Monday/Wednesday/Friday. You can confirm your exact lane timing " +
          "on the Live Map Dashboard or by contacting your ward office."
        );
      }

      if (q.includes("overflow") || q.includes("bin")) {
        return (
          "To report an overflowing bin, open the Citizen Reporter tab, tap on the map to " +
          "mark the location, choose *Bin Overflow* as the issue type, attach a photo, and submit. " +
          "Your report will feed directly into the AI prediction pipeline and the nearest truck will " +
          "be prioritised."
        );
      }

      if (q.includes("hotspot") || q.includes("ai")) {
        return (
          "AI hotspots are locations where the model predicts a high probability of overflow based " +
          "on past complaints, bin sensor levels, events and traffic. You can view them on the AI " +
          "Predictions page as a heatmap, along with confidence scores and forecast windows."
        );
      }

      if (q.includes("segregate") || q.includes("segregation") || q.includes("how can i segregate")) {
        return (
          "Basic segregation guidelines:\n" +
          "• *Green bin*: food scraps, vegetable peels, garden waste (wet).\n" +
          "• *Blue bin*: paper, plastic, metal, glass (dry & recyclable).\n" +
          "• *Red bin*: sanitary and hazardous waste.\n" +
          "E‑waste and bulky items should be dropped at authorised collection centres, not street bins."
        );
      }

      if (q.includes("status") || q.includes("track") || q.includes("complaint")) {
        return (
          "You can track a complaint by opening the Citizen Reporter page and matching your Report ID " +
          "(e.g. KOR‑123456) with the recent reports list, or by entering it in the municipal helpdesk. " +
          "Future versions of this chatbot can read your ID and fetch live status automatically."
        );
      }

      if (q.includes("ewaste") || q.includes("e-waste") || q.includes("battery")) {
        return (
          "E‑waste such as batteries, chargers, and electronics should *never* be placed in regular bins. " +
          "Please use your ward's authorised e‑waste collection points or scheduled drives. The dashboard's " +
          "AI layer can highlight areas where hazardous waste is repeatedly reported."
        );
      }

      // Default
      return (
        "I couldn’t fully understand that, but I can help with: collection schedules, waste segregation, " +
        "reporting or tracking complaints, and AI hotspot explanations. Try asking, \"What are today's " +
        "hotspots?\" or \"How do I report an overflowing bin?\""
      );
    }

    // Rule-based knowledge base (array of objects)
    const kb = [
      // 1 Collection schedules
      {
        keywords: ["collection schedule","collection schedules","today's collection","today collection","when is collection","pickup schedule","schedule for collection","garbage pickup time"],
        answer: "Collection schedules vary by zone. In Koramangala Zone A, general waste is collected Mon/Wed/Fri at 7:00–9:00 AM. Recyclables are collected Tue/Thu at 8:00–10:00 AM. Bulk items are picked up by appointment. Use your house/ward code for exact times.",
        isResolved: true
      },
      // 2 Weekend or holiday collection rules
      {
        keywords: ["weekend collection","holiday collection","collection on sunday","sunday pickup","holiday pickup","public holiday collection","bank holiday collection"],
        answer: "Weekend and public-holiday collections are limited. Essential zones get reduced service on Sundays/holidays. If your area is designated essential it will show on the local schedule; otherwise expect next business-day pickup. Emergency overflow reporting remains available.",
        isResolved: true
      },
      // 3 Overflow reporting
      {
        keywords: ["overflow","overflowing bin","overflowing","bin overflow","overflow report","overflowing trash","overflowing garbage"],
        answer: "To report an overflowing bin, please provide: bin location or nearest landmark, optional photo, and urgency level. Reports are triaged—overflow in public spaces is high priority and usually addressed within 6–12 hours depending on resources.",
        isResolved: false
      },
      // 4 Complaint tracking
      {
        keywords: ["complaint status","track complaint","complaint tracking","status of complaint","where is my complaint","complaint id","check status"],
        answer: "To track a complaint, enter your complaint ID. Statuses: Received → In Progress → Scheduled → Completed. If your ID is missing, we can search by phone number or address with permission.",
        isResolved: false
      },
      // 5 Waste segregation rules (wet, dry, e-waste)
      {
        keywords: ["segregation","wet waste","dry waste","e-waste","separate waste","wet dry ewaste","how to segregate","segregate waste"],
        answer: "Segregation: Wet (food/biodegradable) in green/compost bins; Dry (paper, plastic, metal, glass) in blue/recyclables; E-waste (chargers, batteries, electronics) to designated e‑waste drop points. Always remove food residue from recyclables and keep hazardous items separate.",
        isResolved: true
      },
      // 6 Advanced segregation rules
      {
        keywords: ["advanced segregation","multi-bin rules","segregation rules advanced","separation rules","recyclable grading","how to sort plastics","plastic numbers","ldpe pet hdpe"],
        answer: "Advanced tips: rinse containers, flatten cardboard, keep soft plastics separate for take-back programs, separate mixed-material items (e.g., electronics with batteries). Check local drop-off lists for plastics not accepted curbside.",
        isResolved: true
      },
      // 7 AI hotspot prediction
      {
        keywords: ["hotspot","hotspots","ai hotspot","ai prediction hotspot","predict hotspots","waste hotspot","garbage hotspot","hotspot prediction"],
        answer: "AI hotspot prediction uses historic fill patterns, event calendars, weather, and sensor data to forecast likely overflow zones in the next 24–72 hours. Hotspots are scored; top-ranked hotspots get proactive collection or route adjustments.",
        isResolved: true
      },
      // 8 How AI models work
      {
        keywords: ["how ai works","how models work","model explanation","ai model","prediction model","machine learning","ml model"],
        answer: "Our models combine time-series forecasting with spatial clustering. They learn from sensor fill-levels, route GPS traces, and citizen reports, then predict where bins will fill faster. Models are retrained weekly and validated against actual collections.",
        isResolved: true
      },
      // 9 Missed pickups
      {
        keywords: ["missed pickup","missed collection","not collected","skipped pickup","pickup missed","missed garbage"],
        answer: "If your scheduled pickup was missed, report it via the 'Missed Pickup' option. Provide address/zone and scheduled date. Missed pickup reports are usually resolved within 24–48 hours and may trigger immediate dispatch if repeated.",
        isResolved: false
      },
      //10 Photo upload help
      {
        keywords: ["upload photo","photo help","attach photo","how to attach photo","image upload","send photo","photo not uploading"],
        answer: "To attach a photo: click the paperclip, choose an image (JPG/PNG). Good photos show the whole bin/landmark and a close shot of the overflow. Include a timestamp and nearby sign/landmark for faster verification.",
        isResolved: true
      },
      //11 Priority levels and response time
      {
        keywords: ["priority","response time","how fast","response","urgent","high priority","low priority","triage"],
        answer: "Priority tiers: Emergency (e.g., medical/hazardous spill) — immediate; High (public overflow/blocked roads) — 6–12 hours; Medium (missed pickups) — 24–48 hours; Low (non-urgent advice) — 3–7 days. Use the urgent flag for serious risks.",
        isResolved: true
      },
      //12 Rewards and gamification
      {
        keywords: ["rewards","gamification","points","eco rewards","reward points","incentives","earned points","green rewards"],
        answer: "Our rewards program grants points for reporting, recycling correctly, and volunteering. Points convert to vouchers or public recognition. Register your account to collect points and view your leaderboard.",
        isResolved: true
      },
      //13 Bin size and capacity
      {
        keywords: ["bin size","capacity","how big is bin","bin capacity","bin dimensions","large bin","small bin","capacity limits"],
        answer: "Common public bin sizes: 120L (small), 240L (standard), 1100L (large). Capacity depends on container type and compaction. For frequent overflows consider requesting a larger bin or more frequent pickup.",
        isResolved: false
      },
      //14 Bulk waste and construction debris
      {
        keywords: ["bulk waste","construction debris","bulk pickup","furniture pickup","bulky items","construction waste","large item pickup"],
        answer: "Bulk items (furniture, mattresses, construction debris) require scheduling. Use the bulk pickup request form or contact city services; some items (hazardous materials, certain construction waste) require licensed disposal.",
        isResolved: false
      },
      //15 Payments and subscription fees
      {
        keywords: ["payments","subscription","fees","pay","subscription fees","service fee","paid service","billing"],
        answer: "Most basic collection services are tax-funded. Optional premium services (paid bulky-item pickups or private compost bins) have subscription fees shown during signup. Check the billing portal for invoices and discounts for low-income households.",
        isResolved: true
      },
      //16 Environmental impact
      {
        keywords: ["environmental impact","carbon footprint","emissions","environment","green impact","sustainability","climate"],
        answer: "Proper segregation and timely pickup reduce landfill methane and improve recycling rates. Composting wet waste locally significantly lowers emissions. The city publishes an annual environmental impact report with metrics.",
        isResolved: true
      },
      //17 Health & safety guidelines
      {
        keywords: ["health and safety","safety guidelines","sanitation safety","hazard rules","ppe","safety","health risks"],
        answer: "Avoid direct contact with waste; wear gloves and masks when handling hazardous or biomedical waste. Report sharp or biohazard items immediately. Collection crews follow PPE protocols; citizens should not remove contaminated items themselves.",
        isResolved: true
      },
      //18 Recycling and reuse information
      {
        keywords: ["recycling","reuse","how to recycle","what to recycle","recycle centers","drop-off recycling","reusable","recycling rules"],
        answer: "Recycle clean paper, cardboard, glass, and most plastics marked 1–7 depending on local rules. Drop-off centers accept mixed recyclables and special streams (textiles, hard plastics). Donate reusable furniture via community reuse programs.",
        isResolved: true
      },
      //19 Composting guidance
      {
        keywords: ["composting","how to compost","home compost","compost bin","organic compost","vermicompost","kitchen compost"],
        answer: "Composting basics: collect food scraps (no meat/dairy), use a brown/green balance, turn weekly, keep moist. For small apartments use vermicomposting or municipal drop-off. Finished compost is great for gardens.",
        isResolved: true
      },
      //20 Hazardous/dangerous waste rules
      {
        keywords: ["hazardous waste","dangerous waste","chemicals","battery disposal","paint disposal","hazmat","hazardous materials"],
        answer: "Hazardous materials (batteries, solvents, paints, medical sharps) must NOT go in regular bins. Use scheduled hazardous waste collection events or designated drop-off centers. Packages must be sealed and labeled.",
        isResolved: true
      },
      //21 Noise and timing
      {
        keywords: ["noise","collection noise","early morning noise","truck noise","timing rules","noise rules","quiet hours"],
        answer: "Collection typically occurs 6:00–10:00 AM to minimize traffic impact. Noise regulations limit loud work during night hours; if collections happen outside permitted times repeatedly, file a noise complaint with location and times.",
        isResolved: false
      },
      //22 Pets and animal-related waste
      {
        keywords: ["pet waste","animal waste","dog poop","pet poop","pet waste disposal","animal waste bins"],
        answer: "Pet waste should be bagged and placed in general waste (not recycling or compost unless city specifies pet-waste compost stream). For public parks, use park pet waste bins where provided to avoid contamination.",
        isResolved: true
      },
      //23 Community volunteer programs
      {
        keywords: ["volunteer","community cleanup","volunteering","cleanup drive","community program","volunteer program"],
        answer: "Community volunteer programs and cleanup drives are organized monthly. Sign up on the community portal to receive assignments and earn reward points. Volunteers get training and PPE for safety.",
        isResolved: true
      },
      //24 Emergency waste services
      {
        keywords: ["emergency waste","spill","biohazard spill","hazard cleanup","chemical spill","emergency cleanup","urgent waste service"],
        answer: "Emergency spills and hazardous incidents require immediate reporting via the emergency hotline. Provide exact location and nature of material. Emergency teams will isolate and remediate the site as priority.",
        isResolved: false
      },
      //25 Accessibility support
      {
        keywords: ["accessibility","disabled support","accessible services","assistance","elderly pickup","support for disabled","accessible collection"],
        answer: "Accessibility support includes assisted pickup for residents with mobility issues. Register via the accessibility form to request doorstep collection or special assistance during scheduled rounds.",
        isResolved: true
      },
      //26 Complaints about poor service
      {
        keywords: ["poor service","bad service","complaint","service complaint","service quality","unclean area","service issues"],
        answer: "We apologize for poor service. Provide date/time, location, and photos if possible. Repeated poor service cases are escalated to supervisors and may prompt route audits. Track your complaint via the provided ID.",
        isResolved: false
      },
      //27 Unknown/unsolved cases fallback
      {
        keywords: ["unknown","not sure","help me","i don't know","confused","other","unsure","what do i do"],
        answer: "I didn't understand that fully. Can you rephrase or provide more details like location, complaint ID, or a photo? If it's urgent, mark it as high priority.",
        isResolved: false
      },
      //28 Complaint escalation process
      {
        keywords: ["escalate","escalation","supervisor","manager","escalation process","escalate complaint"],
        answer: "Escalation: after two unresolved reports, the case is forwarded to a supervisor for review. Provide complaint IDs and any photos. Expect supervisor review within 48 hours.",
        isResolved: false
      },
      //29 Policy and fines
      {
        keywords: ["fines","penalty","litter fine","illegal dumping fine","penalties","policy","rules and fines"],
        answer: "Illegal dumping and improper hazardous disposal can incur fines per municipal code. Fines vary by offense; education and warnings are issued first for minor infractions. Check the city's waste ordinance for details.",
        isResolved: true
      },
      //30 Data privacy and reporting
      {
        keywords: ["privacy","data","personal data","how data used","privacy policy","reporting data"],
        answer: "Citizen reports store minimal contact info to enable follow-ups. Data is used to improve services, aggregated for analytics, and handled per the city's privacy policy. Anonymous reports are accepted but limit follow-up.",
        isResolved: true
      },
      //31 Route optimization & proactive pickups
      {
        keywords: ["route optimization","route","proactive pickup","dynamic routing","driver route","optimized routes","route change"],
        answer: "We use dynamic routing to reassign trucks based on live reports and sensor data. Proactive pickups are scheduled for predicted hotspots to avoid overflow; drivers receive updated routes during the shift.",
        isResolved: true
      },
      //32 Micro-action tips & quick fixes
      {
        keywords: ["quick fix","what can i do now","temporary fix","short term fix","immediate action"],
        answer: "Short-term actions: relocate waste to the next nearest collection bin, bag waste tightly, notify neighbors, or temporarily store wet waste in sealed containers to avoid pests until pickup. Report to schedule pickup if overflow persists.",
        isResolved: true
      }
    ];

    // Utility helpers
    function normalize(text){
      return (text || "").toString().toLowerCase().trim();
    }

    function escapeHtml(str){
      if (!str) return "";
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    // Find best KB match by counting keyword overlaps (substring match)
    function findBestMatch(input){
      const msg = normalize(input);
      let best = null;
      let bestCount = 0;
      for(const item of kb){
        let count = 0;
        for(const kw of item.keywords){
          if(!kw) continue;
          if(msg.includes(kw.toLowerCase())) count++;
          // also check individual words of keyword to improve matches
          const parts = kw.toLowerCase().split(/\s+/);
          for(const p of parts){
            if(p && msg.includes(p)) count += 0.1; // small boost for partial matches
          }
        }
        if(count > bestCount){
          bestCount = count;
          best = item;
        }
      }
      // If none matched, try single-word fallback
      if(bestCount === 0){
        for(const item of kb){
          for(const kw of item.keywords){
            if(normalize(kw) && msg.includes(normalize(kw))){
              best = item;
              bestCount = 1;
              break;
            }
          }
          if(bestCount) break;
        }
      }
      return {match: best, score: bestCount};
    }

    // Append message (bot accepts HTML, user messages are sanitized before passing)
    function appendMessage(sender, htmlContent){
      const wrapper = document.createElement("div");
      wrapper.className = "message " + sender;
      const icon = document.createElement("div");
      icon.className = "message-icon";
      icon.innerHTML = sender === "bot" ? '<i class="fas fa-robot"></i>' : '<i class="fas fa-user"></i>';
      const bubble = document.createElement("div");
      bubble.className = "message-bubble";
      bubble.innerHTML = htmlContent;
      wrapper.appendChild(icon);
      wrapper.appendChild(bubble);
      chatMessages.appendChild(wrapper);
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // Simulated bot reply (typing delay)
    function botReply(text){
      appendMessage("bot", "<em>typing…</em>");
      setTimeout(()=>{
        const lastTyping = chatMessages.querySelector(".message.bot:last-child");
        if(lastTyping) lastTyping.remove();
        appendMessage("bot", text);
      }, 600 + Math.min((text || "").length * 6, 1200));
    }

    // Resize textarea helper
    function resizeTextarea(){
      chatInput.style.height = "auto";
      const max = 120;
      chatInput.style.height = Math.min(chatInput.scrollHeight, max) + "px";
    }

    // Form submit
    chatForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const raw = (chatInput.value || "").trim();
      if (!raw) return;
      appendMessage("user", escapeHtml(raw).replace(/\n/g, "<br>"));
      chatInput.value = "";
      resizeTextarea();

      const {match, score} = findBestMatch(raw);
      setTimeout(()=>{
        if(!match || score === 0){
          botReply("I didn’t understand, can you rephrase or add a location/ID?");
        } else {
          let response = match.answer;
          if(!match.isResolved){
            response += "<div class='small-muted'>If this is urgent, mark as high priority or attach a photo for faster action.</div>";
          }
          botReply(response);
        }
      }, 250);
    });

    // Quick topic chips
    document.querySelectorAll(".faq-chips .chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var q = chip.getAttribute("data-question") || chip.textContent;
        input.value = q;
        input.focus();
        resizeTextarea();
      });
    });

    // Ideas panel toggle
    if (chatIdeasBtn && chatIdeasPanel) {
      chatIdeasBtn.addEventListener("click", function () {
        const isHidden = chatIdeasPanel.hasAttribute("hidden");
        if (isHidden) chatIdeasPanel.removeAttribute("hidden");
        else chatIdeasPanel.setAttribute("hidden", "hidden");
      });
    }

    // Attach/photo upload
    if (chatAttachBtn && chatFileInput) {
      chatAttachBtn.addEventListener("click", ()=> chatFileInput.click());
      chatFileInput.addEventListener("change", function (e) {
        const file = e.target.files && e.target.files[0];
        if(!file) return;
        const reader = new FileReader();
        reader.onload = function(ev){
          const imgHtml = `<div><strong>Photo attached:</strong><br><img src="${ev.target.result}" class="preview-img" alt="attached image" /></div>`;
          appendMessage("user", imgHtml);
          botReply("Thanks — I've received the photo. If you'd like quicker verification, add a short description or location.");
        };
        reader.readAsDataURL(file);
        e.target.value = "";
      });
    }

    // Enter to send (Shift+Enter newline)
    chatInput.addEventListener("keydown", function(e){
      if(e.key === "Enter" && !e.shiftKey){
        e.preventDefault();
        chatForm.requestSubmit();
      }
    });

    // initial resize/focus
    resizeTextarea();
    chatInput.focus();
  });
})();

// End of chatbot.js
