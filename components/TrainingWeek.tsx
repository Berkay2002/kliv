import { contactPage, judoFacts, organizationInfo } from "@/config/content"
import { Week } from "./Week"

const { address, mapLink } = organizationInfo

/** After someone has booked a trial: the day steps forward, with the time and the way there. The trial button in the header goes away. */
export const TrainingWeek = () => (
  <Week days={["mån", "tis", "ons", "tor", "fre", "lör", "sön"]} active={judoFacts.weekday} className="first-training">
    <div>
      <h2 className="type-medium">{contactPage.trial.thanks.training}</h2>
      <p className="type-large">{judoFacts.days} {judoFacts.time}</p>
      <p>{address.hall}, <span>{address.street}</span></p>
      <a href={mapLink} className="link">{contactPage.visit.map}</a>
    </div>
  </Week>
)
