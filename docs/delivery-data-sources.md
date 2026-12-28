# Kenya delivery dataset sources

The delivery selector uses one primary pickup hub per county for the first release. It is an operational planning dataset, not a promise of carrier SLA; the transit windows are estimates and must be confirmed before dispatch.

## Sources checked

- G4S Kenya, **Where We Operate**: https://www.g4s.com/en-ke/who-we-are/where-we-operate
  - States that G4S operates in over 140 locations across all 47 counties and lists regional service centers, including the National Courier Hub in Embakasi.
- G4S Kenya, **Our Kenya Operations**: https://www.g4s.com/en-ke/our-kenya-operations
  - Official Kenya operations page used to corroborate the nationwide service-center network.
- Fargo Courier, **Our Branches**: https://www.fargocourier.co.ke/our-branches/
  - Official current branch-directory page; its rendered text is dynamic, so the implementation uses named hubs corroborated by Fargo’s official pages and known branch-directory results.
- Fargo Courier, **About Us**: https://www.fargocourier.co.ke/staging/about-us/
  - States that Fargo has a network of over 100 branches, depots and drop-off points countrywide and names major towns including Nakuru, Malindi, Nyeri, Meru, Eldoret, Embu, Kisumu, Naivasha, Kericho, Kisii and Kitale.

The live database stores 47 active county hub rows. `available_carrier = both` is used only for the primary hubs selected for the first release where Fargo coverage is supported by the above Fargo network references or branch-directory results; all remaining counties remain G4S-available so every county has a working pickup path. Staff should confirm remote or bulky e-bike freight before dispatch.
