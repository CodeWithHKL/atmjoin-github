import { HeroCarousel } from "./HeroCarousel";
import { BranchCards } from "./BranchCards";
import { TrackCards } from "./TrackCards";
import { IntakeCards } from "./IntakeCards";
import { ProcessStepper } from "./ProcessStepper";
import { FindYourFit } from "./FindYourFit";
import { PeopleStories } from "./PeopleStories";
import { NeedHelp } from "./NeedHelp";

export function LandingSections() {
  return (
    <>
      <HeroCarousel />
      <BranchCards />
      <TrackCards />
      <IntakeCards />
      <ProcessStepper />
      <FindYourFit />
      <PeopleStories />
      <NeedHelp />
    </>
  );
}
