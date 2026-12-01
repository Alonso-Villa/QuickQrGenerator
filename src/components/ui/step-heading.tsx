interface StepHeadingProps {
  label: string;
  text: string;
}

/** "Step N | instruction" — divider is vertical on wide screens, horizontal on small ones. */
export function StepHeading({ label, text }: StepHeadingProps) {
  return (
    <h2 className="flex flex-col items-center gap-2 text-center font-bold text-light-blue wide:flex-row wide:gap-0">
      <span className="text-xl wide:text-3xl">{label}</span>
      <span aria-hidden="true" className="h-[3px] w-[100px] bg-light-blue wide:mx-[30px] wide:h-[50px] wide:w-[3px]" />
      <span className="text-lg wide:text-xl">{text}</span>
    </h2>
  );
}
