const DATA_SOURCE_URL =
  "https://www.rgcareerconsultants.com/2022/05/admission-statistic-links-across-blog.html?m=1";

export default function DataSourceCredit({
  className = "",
  linkClassName = "",
}) {
  return (
    <p className={`text-xs leading-5 ${className}`}>
      Most of our data comes from this blog, which publishes admission statistics
      obtained through RTI:{" "}
      <a
        href={DATA_SOURCE_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Source: admission statistics blog (opens in a new tab)"
        className={`-mx-1 inline-flex min-h-6 items-center rounded px-1 font-bold underline underline-offset-4 transition ${linkClassName}`}
      >
        Source
      </a>
      .
    </p>
  );
}
